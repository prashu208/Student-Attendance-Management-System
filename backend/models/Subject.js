const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    subjectName: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [2, 'Subject name must be at least 2 characters long'],
      maxlength: [120, 'Subject name cannot exceed 120 characters'],
    },
    subjectCode: {
      type: String,
      required: [true, 'Subject code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [30, 'Subject code cannot exceed 30 characters'],
    },
    teacherName: {
      type: String,
      required: [true, 'Teacher name is required'],
      trim: true,
      minlength: [2, 'Teacher name must be at least 2 characters long'],
      maxlength: [120, 'Teacher name cannot exceed 120 characters'],
    },
  },
  {
    timestamps: true,
  }
);

subjectSchema.index({ subjectName: 'text', subjectCode: 'text', teacherName: 'text' });

module.exports = mongoose.model('Subject', subjectSchema);
