const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Create a new student
// @route   POST /api/students
// @access  Private
const createStudent = asyncHandler(async (req, res) => {
  const name = String(req.body.name).trim();
  const rollNumber = String(req.body.rollNumber).trim().toUpperCase();
  const email = String(req.body.email).trim().toLowerCase();
  const course = String(req.body.course).trim();
  const semester = Number(req.body.semester);

  const duplicateRoll = await Student.findOne({ rollNumber });
  if (duplicateRoll) {
    throw new ApiError(409, `Roll number "${rollNumber}" is already registered.`);
  }

  const duplicateEmail = await Student.findOne({ email });
  if (duplicateEmail) {
    throw new ApiError(409, `Email "${email}" is already registered to another student.`);
  }

  const student = await Student.create({
    name,
    rollNumber,
    email,
    course,
    semester,
  });

  res.status(201).json({
    success: true,
    message: 'Student added successfully.',
    data: student,
  });
});

// @desc    Get all students with optional search & semester filter
// @route   GET /api/students
// @access  Private
const getAllStudents = asyncHandler(async (req, res) => {
  const { search, semester } = req.query;
  const query = {};

  if (semester !== undefined && semester !== '' && semester !== 'all') {
    const semNum = Number(semester);
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 12) {
      throw new ApiError(400, 'Semester filter must be an integer between 1 and 12.');
    }
    query.semester = semNum;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ name: regex }, { rollNumber: regex }, { email: regex }, { course: regex }];
  }

  const students = await Student.find(query).sort({ rollNumber: 1, createdAt: -1 });

  res.status(200).json({
    success: true,
    count: students.length,
    data: students,
  });
});

// @desc    Get single student by ID along with attendance summary
// @route   GET /api/students/:id
// @access  Private
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const attendanceRecords = await Attendance.find({ student: student._id })
    .populate('subject', 'subjectName subjectCode teacherName')
    .sort({ date: -1, createdAt: -1 });

  const totalClasses = attendanceRecords.length;
  const presentDays = attendanceRecords.filter((r) => r.status === 'Present').length;
  const absentDays = totalClasses - presentDays;
  const attendancePercentage =
    totalClasses > 0 ? Number(((presentDays / totalClasses) * 100).toFixed(2)) : 0;

  res.status(200).json({
    success: true,
    data: {
      student,
      attendanceSummary: {
        totalClasses,
        presentDays,
        absentDays,
        attendancePercentage,
      },
      recentAttendance: attendanceRecords.slice(0, 10),
    },
  });
});

// @desc    Update student details
// @route   PUT /api/students/:id
// @access  Private
const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  const name = String(req.body.name).trim();
  const rollNumber = String(req.body.rollNumber).trim().toUpperCase();
  const email = String(req.body.email).trim().toLowerCase();
  const course = String(req.body.course).trim();
  const semester = Number(req.body.semester);

  const duplicateRoll = await Student.findOne({
    rollNumber,
    _id: { $ne: student._id },
  });
  if (duplicateRoll) {
    throw new ApiError(409, `Roll number "${rollNumber}" is already assigned to another student.`);
  }

  const duplicateEmail = await Student.findOne({
    email,
    _id: { $ne: student._id },
  });
  if (duplicateEmail) {
    throw new ApiError(409, `Email "${email}" is already assigned to another student.`);
  }

  student.name = name;
  student.rollNumber = rollNumber;
  student.email = email;
  student.course = course;
  student.semester = semester;

  const updatedStudent = await student.save();

  res.status(200).json({
    success: true,
    message: 'Student updated successfully.',
    data: updatedStudent,
  });
});

// @desc    Delete student and associated attendance records
// @route   DELETE /api/students/:id
// @access  Private
const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    throw new ApiError(404, 'Student not found.');
  }

  await Attendance.deleteMany({ student: student._id });
  await student.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Student deleted successfully.',
    data: { id: req.params.id },
  });
});

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};
