const Subject = require('../models/Subject');
const Attendance = require('../models/Attendance');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Create a new subject
// @route   POST /api/subjects
// @access  Private
const createSubject = asyncHandler(async (req, res) => {
  const subjectName = String(req.body.subjectName).trim();
  const subjectCode = String(req.body.subjectCode).trim().toUpperCase();
  const teacherName = String(req.body.teacherName).trim();

  const existingSubject = await Subject.findOne({ subjectCode });
  if (existingSubject) {
    throw new ApiError(409, `Subject code "${subjectCode}" already exists.`);
  }

  const subject = await Subject.create({
    subjectName,
    subjectCode,
    teacherName,
  });

  res.status(201).json({
    success: true,
    message: 'Subject added successfully.',
    data: subject,
  });
});

// @desc    Get all subjects with optional search filter
// @route   GET /api/subjects
// @access  Private
const getAllSubjects = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const query = {};

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [{ subjectName: regex }, { subjectCode: regex }, { teacherName: regex }];
  }

  const subjects = await Subject.find(query).sort({ subjectCode: 1, createdAt: -1 });

  res.status(200).json({
    success: true,
    count: subjects.length,
    data: subjects,
  });
});

// @desc    Get individual subject by ID with attendance stats
// @route   GET /api/subjects/:id
// @access  Private
const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  const records = await Attendance.find({ subject: subject._id });
  const totalRecords = records.length;
  const presentCount = records.filter((r) => r.status === 'Present').length;
  const absentCount = totalRecords - presentCount;
  const attendancePercentage =
    totalRecords > 0 ? Number(((presentCount / totalRecords) * 100).toFixed(2)) : 0;

  res.status(200).json({
    success: true,
    data: {
      subject,
      attendanceSummary: {
        totalRecords,
        presentCount,
        absentCount,
        attendancePercentage,
      },
    },
  });
});

// @desc    Update subject details
// @route   PUT /api/subjects/:id
// @access  Private
const updateSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  const subjectName = String(req.body.subjectName).trim();
  const subjectCode = String(req.body.subjectCode).trim().toUpperCase();
  const teacherName = String(req.body.teacherName).trim();

  const duplicateCode = await Subject.findOne({
    subjectCode,
    _id: { $ne: subject._id },
  });
  if (duplicateCode) {
    throw new ApiError(409, `Subject code "${subjectCode}" is already used by another subject.`);
  }

  subject.subjectName = subjectName;
  subject.subjectCode = subjectCode;
  subject.teacherName = teacherName;

  const updatedSubject = await subject.save();

  res.status(200).json({
    success: true,
    message: 'Subject updated successfully.',
    data: updatedSubject,
  });
});

// @desc    Delete subject and associated attendance records
// @route   DELETE /api/subjects/:id
// @access  Private
const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    throw new ApiError(404, 'Subject not found.');
  }

  await Attendance.deleteMany({ subject: subject._id });
  await subject.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Subject deleted successfully.',
    data: { id: req.params.id },
  });
});

module.exports = {
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
};
