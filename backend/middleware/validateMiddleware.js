const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new ApiError(400, `Invalid ${paramName} parameter.`));
  }
  return next();
};

const validateRegisterInput = (req, res, next) => {
  const { name, email, password } = req.body;
  const errors = [];

  if (!name || String(name).trim().length < 2) {
    errors.push('Full name must be at least 2 characters long.');
  }
  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    errors.push('A valid email address is required.');
  }
  if (!password || String(password).length < 6) {
    errors.push('Password must be at least 6 characters long.');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, errors[0], errors));
  }
  return next();
};

const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    return next(new ApiError(400, 'Please enter a valid email address.'));
  }
  if (!password) {
    return next(new ApiError(400, 'Password is required.'));
  }
  return next();
};

const validateStudentInput = (req, res, next) => {
  const { name, rollNumber, email, course, semester } = req.body;
  const errors = [];

  if (!name || String(name).trim().length < 2) {
    errors.push('Student name must be at least 2 characters long.');
  }
  if (!rollNumber || !String(rollNumber).trim()) {
    errors.push('Roll number is required.');
  }
  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    errors.push('A valid student email is required.');
  }
  if (!course || !String(course).trim()) {
    errors.push('Course name is required.');
  }
  const semNum = Number(semester);
  if (!Number.isInteger(semNum) || semNum < 1 || semNum > 12) {
    errors.push('Semester must be an integer between 1 and 12.');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, errors[0], errors));
  }
  return next();
};

const validateSubjectInput = (req, res, next) => {
  const { subjectName, subjectCode, teacherName } = req.body;
  const errors = [];

  if (!subjectName || String(subjectName).trim().length < 2) {
    errors.push('Subject name must be at least 2 characters long.');
  }
  if (!subjectCode || !String(subjectCode).trim()) {
    errors.push('Subject code is required.');
  }
  if (!teacherName || String(teacherName).trim().length < 2) {
    errors.push('Teacher name must be at least 2 characters long.');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, errors[0], errors));
  }
  return next();
};

module.exports = {
  validateObjectId,
  validateRegisterInput,
  validateLoginInput,
  validateStudentInput,
  validateSubjectInput,
};
