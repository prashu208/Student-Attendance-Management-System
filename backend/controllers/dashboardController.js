const Student = require('../models/Student');
const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const asyncHandler = require('../utils/asyncHandler');
const { formatDateUTC } = require('../utils/dateUtils');

// @desc    Get aggregated dashboard statistics from MongoDB
// @route   GET /api/dashboard
// @access  Private
const getDashboardStats = asyncHandler(async (req, res) => {
  const [totalStudents, totalSubjects, totalAttendanceRecords, presentCount, subjects, allRecent] =
    await Promise.all([
      Student.countDocuments(),
      Subject.countDocuments(),
      Attendance.countDocuments(),
      Attendance.countDocuments({ status: 'Present' }),
      Subject.find({}).sort({ subjectCode: 1 }),
      Attendance.find({})
        .populate('student', 'name rollNumber course semester')
        .populate('subject', 'subjectName subjectCode teacherName')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

  const absentCount = totalAttendanceRecords - presentCount;
  const overallAttendancePercentage =
    totalAttendanceRecords > 0
      ? Number(((presentCount / totalAttendanceRecords) * 100).toFixed(2))
      : 0;

  // Subject-wise statistics using MongoDB aggregation
  const subjectAggregation = await Attendance.aggregate([
    {
      $group: {
        _id: '$subject',
        totalRecords: { $sum: 1 },
        presentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] },
        },
        absentCount: {
          $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] },
        },
      },
    },
  ]);

  const subjectAggMap = new Map(subjectAggregation.map((item) => [String(item._id), item]));

  const subjectWiseStats = subjects.map((subject) => {
    const stats = subjectAggMap.get(String(subject._id)) || {
      totalRecords: 0,
      presentCount: 0,
      absentCount: 0,
    };
    const attendancePercentage =
      stats.totalRecords > 0
        ? Number(((stats.presentCount / stats.totalRecords) * 100).toFixed(2))
        : 0;
    return {
      subjectId: subject._id,
      subjectName: subject.subjectName,
      subjectCode: subject.subjectCode,
      teacherName: subject.teacherName,
      totalRecords: stats.totalRecords,
      presentCount: stats.presentCount,
      absentCount: stats.absentCount,
      attendancePercentage,
    };
  });

  // Weekly attendance overview (last 7 calendar days in UTC)
  const today = new Date();
  const todayUTC = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())
  );
  const sevenDaysAgoUTC = new Date(todayUTC);
  sevenDaysAgoUTC.setUTCDate(todayUTC.getUTCDate() - 6);

  const weeklyAggregation = await Attendance.aggregate([
    {
      $match: {
        date: { $gte: sevenDaysAgoUTC, $lte: todayUTC },
      },
    },
    {
      $group: {
        _id: '$date',
        present: { $sum: { $cond: [{ $eq: ['$status', 'Present'] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } },
        total: { $sum: 1 },
      },
    },
  ]);

  const weeklyMap = new Map(
    weeklyAggregation.map((item) => [formatDateUTC(item._id), item])
  );

  const dayFormatter = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });

  const weeklyOverview = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(sevenDaysAgoUTC);
    d.setUTCDate(sevenDaysAgoUTC.getUTCDate() + i);
    const dateKey = formatDateUTC(d);
    const dayStats = weeklyMap.get(dateKey) || { present: 0, absent: 0, total: 0 };
    weeklyOverview.push({
      date: dateKey,
      label: `${dayFormatter.format(d)} (${dateKey.slice(5)})`,
      present: dayStats.present,
      absent: dayStats.absent,
      total: dayStats.total,
      percentage:
        dayStats.total > 0 ? Number(((dayStats.present / dayStats.total) * 100).toFixed(2)) : 0,
    });
  }

  const recentActivity = allRecent.filter((item) => item.student && item.subject);

  res.status(200).json({
    success: true,
    data: {
      summary: {
        totalStudents,
        totalSubjects,
        totalAttendanceRecords,
        presentCount,
        absentCount,
        overallAttendancePercentage,
      },
      presentVsAbsent: [
        { name: 'Present', value: presentCount },
        { name: 'Absent', value: absentCount },
      ],
      weeklyOverview,
      subjectWiseStats,
      recentActivity,
    },
  });
});

module.exports = {
  getDashboardStats,
};
