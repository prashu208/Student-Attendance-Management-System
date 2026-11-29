const ApiError = require('./ApiError');

/**
 * Normalizes a YYYY-MM-DD string (or ISO date string) to UTC midnight Date.
 */
const normalizeDateToUTC = (dateInput) => {
  if (!dateInput) {
    throw new ApiError(400, 'Attendance date is required.');
  }

  const raw = String(dateInput).trim();
  const datePart = raw.includes('T') ? raw.split('T')[0] : raw;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    throw new ApiError(400, 'Invalid date format. Expected YYYY-MM-DD.');
  }

  const parsed = new Date(`${datePart}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== datePart) {
    throw new ApiError(400, 'Invalid calendar date provided.');
  }

  return parsed;
};

/**
 * Formats a Date object as YYYY-MM-DD in UTC.
 */
const formatDateUTC = (date) => {
  return new Date(date).toISOString().slice(0, 10);
};

module.exports = {
  normalizeDateToUTC,
  formatDateUTC,
};
