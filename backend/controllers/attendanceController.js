const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizeDateToUTC, formatDateUTC } = require('../utils/dateUtils');

const VALID_STATUSES = ['Present', 'Absent'];

const computeSummary = (records) => {
  const totalRecords = records.length;
  const presentDays = records.filter((r) => r.status === 'Present').length;
  const absentDays = totalRecords - presentDays;
  const attendancePercentage =
    totalRecords > 0 ? Number(((presentDays / totalRecords) * 100).toFixed(2)) : 0;

  return {
    totalRecords,
    presentDays,
    absentDays,
    attendancePercentage,
  };
};

// @desc    Mark attendance (supports single entry or bulk array for a subject & date)
// @route   POST /api/attendance
// @access  Private
const markAttendance = asyncHandler(async (req, res) => {
  const { date, records } = req.body;
  const subjectId = req.body.subjectId || req.body.subject;

  if (!subjectId || !mongoose.Types.ObjectId.isValid(subjectId)) {
    throw new ApiError(400, 'A valid subject ID is required.');
  }

  const normalizedDate = normalizeDateToUTC(date);
  const subject = await Subject.findById(subjectId);
  if (!subject) {
    throw new ApiError(404, 'Selected subject not found.');
  }

  // Normalize single or bulk payload into a uniform array
  const entries = Array.isArray(records)
    ? records
    : [
        {
          studentId: req.body.studentId || req.body.student,
          status: req.body.status,
        },
      ];

  if (entries.length === 0) {
    throw new ApiError(400, 'At least one student attendance entry is required.');
  }

  const seenStudentIds = new Set();
  const validatedEntries = [];

  for (const entry of entries) {
    const sid = entry.studentId || entry.student;
    if (!sid || !mongoose.Types.ObjectId.isValid(sid)) {
      throw new ApiError(400, 'Each attendance entry must include a valid student ID.');
    }
    const sidStr = String(sid);
    if (seenStudentIds.has(sidStr)) {
      throw new ApiError(400, 'Duplicate student entries found in the same submission.');
    }
    if (!VALID_STATUSES.includes(entry.status)) {
      throw new ApiError(400, 'Attendance status must be either "Present" or "Absent".');
    }
    seenStudentIds.add(sidStr);
    validatedEntries.push({
      student: sidStr,
      subject: subject._id,
      date: normalizedDate,
      status: entry.status,
      markedBy: req.user._id,
    });
  }

  const studentIds = validatedEntries.map((e) => e.student);
  const existingStudents = await Student.find({ _id: { $in: studentIds } }).select('_id name rollNumber');
  if (existingStudents.length !== studentIds.length) {
    throw new ApiError(404, 'One or more selected students do not exist.');
  }

  const existingRecords = await Attendance.find({
    subject: subject._id,
    date: normalizedDate,
    student: { $in: studentIds },
  }).populate('student', 'name rollNumber');

  if (existingRecords.length > 0) {
    const formattedDate = formatDateUTC(normalizedDate);
    if (entries.length === 1) {
      throw new ApiError(
        409,
        `Attendance has already been marked for ${existingRecords[0].student?.name || 'this student'} in ${subject.subjectCode} on ${formattedDate}.`
      );
    }
    const duplicateNames = existingRecords
      .slice(0, 3)
      .map((r) => r.student?.rollNumber || r.student?.name)
      .filter(Boolean)
      .join(', ');
    const suffix = existingRecords.length > 3 ? ` and ${existingRecords.length - 3} more` : '';
    throw new ApiError(
      409,
      `Attendance already exists for ${subject.subjectCode} on ${formattedDate} (${duplicateNames}${suffix}). Duplicate submissions are not allowed.`
    );
  }

  const createdRecords = await Attendance.insertMany(validatedEntries);
  const populatedRecords = await Attendance.find({
    _id: { $in: createdRecords.map((r) => r._id) },
  })
    .populate('student', 'name rollNumber email course semester')
    .populate('subject', 'subjectName subjectCode teacherName');

  res.status(201).json({
    success: true,
    message:
      populatedRecords.length === 1
        ? 'Attendance marked successfully.'
        : `Attendance marked for ${populatedRecords.length} students.`,
    count: populatedRecords.length,
    data: populatedRecords,
  });
});

// @desc    Get all attendance records with optional filters
// @route   GET /api/attendance
// @access  Private
const getAttendanceRecords = asyncHandler(async (req, res) => {
  const { date, subject, student, status, search } = req.query;
  const query = {};

  if (date) {
    query.date = normalizeDateToUTC(date);
  }

  if (subject && subject !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(subject)) {
      throw new ApiError(400, 'Invalid subject filter ID.');
    }
    query.subject = subject;
  }

  if (student && student !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(student)) {
      throw new ApiError(400, 'Invalid student filter ID.');
    }
    query.student = student;
  }

  if (status && status !== 'all') {
    if (!VALID_STATUSES.includes(status)) {
      throw new ApiError(400, 'Invalid status filter. Use Present or Absent.');
    }
    query.status = status;
  }

  let records = await Attendance.find(query)
    .populate('student', 'name rollNumber email course semester')
    .populate('subject', 'subjectName subjectCode teacherName')
    .sort({ date: -1, createdAt: -1 });

  // Exclude records where referenced doc was removed externally
  records = records.filter((r) => r.student && r.subject);

  if (search && String(search).trim()) {
    const term = String(search).trim().toLowerCase();
    records = records.filter(
      (r) =>
        r.student.name.toLowerCase().includes(term) ||
        r.student.rollNumber.toLowerCase().includes(term) ||
        r.subject.subjectName.toLowerCase().includes(term) ||
        r.subject.subjectCode.toLowerCase().includes(term)
    );
  }

  res.status(200).json({
    success: true,
    count: records.length,
    summary: computeSummary(records),
    data: records,
  });
});

// @desc    Get attendance records & summary for a specific student
// @route   GET /api/attendance/student/:studentId
// @access  Private
const getAttendanceByStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.studentId);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const records = await Attendance.find({ student: student._id })
    .populate('subject', 'subjectName subjectCode teacherName')
    .sort({ date: -1, createdAt: -1 });

  const validRecords = records.filter((r) => r.subject);
  const summary = computeSummary(validRecords);

  const subjectMap = new Map();
  for (const record of validRecords) {
    const subId = String(record.subject._id);
    if (!subjectMap.has(subId)) {
      subjectMap.set(subId, {
        subjectId: record.subject._id,
        subjectName: record.subject.subjectName,
        subjectCode: record.subject.subjectCode,
        teacherName: record.subject.teacherName,
        totalClasses: 0,
        presentDays: 0,
        absentDays: 0,
        attendancePercentage: 0,
      });
    }
    const item = subjectMap.get(subId);
    item.totalClasses += 1;
    if (record.status === 'Present') {
      item.presentDays += 1;
    } else {
      item.absentDays += 1;
    }
    item.attendancePercentage = Number(((item.presentDays / item.totalClasses) * 100).toFixed(2));
  }

  res.status(200).json({
    success: true,
    data: {
      student,
      summary,
      subjectWiseBreakdown: Array.from(subjectMap.values()),
      records: validRecords,
    },
  });
});

// @desc    Get attendance records & summary for a specific subject
// @route   GET /api/attendance/subject/:subjectId
// @access  Private
const getAttendanceBySubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.subjectId);
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  const records = await Attendance.find({ subject: subject._id })
    .populate('student', 'name rollNumber email course semester')
    .sort({ date: -1, createdAt: -1 });

  const validRecords = records.filter((r) => r.student);
  const summary = computeSummary(validRecords);

  res.status(200).json({
    success: true,
    data: {
      subject,
      summary,
      records: validRecords,
    },
  });
});

// @desc    Generate comprehensive attendance reports (student-wise and subject-wise)
// @route   GET /api/attendance/summary
// @access  Private
const getAttendanceSummaryReport = asyncHandler(async (req, res) => {
  const { semester, subject, search, startDate, endDate } = req.query;

  const studentFilter = {};
  if (semester && semester !== 'all') {
    const semNum = Number(semester);
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 12) {
      throw new ApiError(400, 'Semester filter must be between 1 and 12.');
    }
    studentFilter.semester = semNum;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    studentFilter.$or = [{ name: regex }, { rollNumber: regex }, { course: regex }];
  }

  const attendanceFilter = {};
  if (subject && subject !== 'all') {
    if (!mongoose.Types.ObjectId.isValid(subject)) {
      throw new ApiError(400, 'Invalid subject filter ID.');
    }
    attendanceFilter.subject = subject;
  }

  if (startDate || endDate) {
    attendanceFilter.date = {};
    if (startDate) {
      attendanceFilter.date.$gte = normalizeDateToUTC(startDate);
    }
    if (endDate) {
      attendanceFilter.date.$lte = normalizeDateToUTC(endDate);
    }
  }

  const [students, subjects, records] = await Promise.all([
    Student.find(studentFilter).sort({ rollNumber: 1 }),
    Subject.find({}).sort({ subjectCode: 1 }),
    Attendance.find(attendanceFilter)
      .populate('student', 'name rollNumber course semester')
      .populate('subject', 'subjectName subjectCode teacherName')
      .sort({ date: -1 }),
  ]);

  const studentIdsSet = new Set(students.map((s) => String(s._id)));
  const filteredRecords = records.filter(
    (r) => r.student && r.subject && studentIdsSet.has(String(r.student._id))
  );

  // Student-wise summary
  const studentReportMap = new Map();
  for (const s of students) {
    studentReportMap.set(String(s._id), {
      studentId: s._id,
      name: s.name,
      rollNumber: s.rollNumber,
      email: s.email,
      course: s.course,
      semester: s.semester,
      totalClasses: 0,
      presentDays: 0,
      absentDays: 0,
      attendancePercentage: 0,
    });
  }

  // Subject-wise summary
  const subjectReportMap = new Map();
  for (const sub of subjects) {
    if (subject && subject !== 'all' && String(sub._id) !== String(subject)) {
      continue;
    }
    subjectReportMap.set(String(sub._id), {
      subjectId: sub._id,
      subjectName: sub.subjectName,
      subjectCode: sub.subjectCode,
      teacherName: sub.teacherName,
      totalClasses: 0,
      presentDays: 0,
      absentDays: 0,
      attendancePercentage: 0,
    });
  }

  for (const rec of filteredRecords) {
    const sItem = studentReportMap.get(String(rec.student._id));
    if (sItem) {
      sItem.totalClasses += 1;
      if (rec.status === 'Present') sItem.presentDays += 1;
      else sItem.absentDays += 1;
      sItem.attendancePercentage = Number(((sItem.presentDays / sItem.totalClasses) * 100).toFixed(2));
    }

    const subItem = subjectReportMap.get(String(rec.subject._id));
    if (subItem) {
      subItem.totalClasses += 1;
      if (rec.status === 'Present') subItem.presentDays += 1;
      else subItem.absentDays += 1;
      subItem.attendancePercentage = Number(
        ((subItem.presentDays / subItem.totalClasses) * 100).toFixed(2)
      );
    }
  }

  const overallSummary = computeSummary(filteredRecords);

  res.status(200).json({
    success: true,
    data: {
      overallSummary,
      studentReports: Array.from(studentReportMap.values()),
      subjectReports: Array.from(subjectReportMap.values()),
      history: filteredRecords.slice(0, 50),
    },
  });
});

// @desc    Delete an attendance record
// @route   DELETE /api/attendance/:id
// @access  Private
const deleteAttendanceRecord = asyncHandler(async (req, res) => {
  const record = await Attendance.findById(req.params.id);
  if (!record) {
    throw new ApiError(404, 'Attendance record not found.');
  }

  await record.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Attendance record deleted successfully.',
    data: { id: req.params.id },
  });
});

module.exports = {
  markAttendance,
  getAttendanceRecords,
  getAttendanceByStudent,
  getAttendanceBySubject,
  getAttendanceSummaryReport,
  deleteAttendanceRecord,
};
