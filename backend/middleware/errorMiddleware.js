const ApiError = require('../utils/ApiError');
const env = require('../config/env');

const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let details = err.details || null;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const messages = Object.values(err.errors).map((e) => e.message);
    message = messages[0] || 'Validation failed';
    details = messages;
  } else if (err.code === 11000) {
    statusCode = 409;
    const keys = Object.keys(err.keyPattern || err.keyValue || {});
    if (keys.includes('student') && keys.includes('subject') && keys.includes('date')) {
      message = 'Attendance has already been marked for this student, subject, and date.';
    } else if (keys.length > 0) {
      const fieldLabel = keys
        .map((k) =>
          k === 'rollNumber'
            ? 'Roll number'
            : k === 'subjectCode'
              ? 'Subject code'
              : k.charAt(0).toUpperCase() + k.slice(1)
        )
        .join(', ');
      message = `${fieldLabel} already exists.`;
    } else {
      message = 'Duplicate record already exists.';
    }
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired.';
  }

  const response = {
    success: false,
    message,
  };

  if (details) {
    response.details = details;
  }
  if (env.nodeEnv === 'development' && statusCode === 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
