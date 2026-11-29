const express = require('express');
const {
  markAttendance,
  getAttendanceRecords,
  getAttendanceByStudent,
  getAttendanceBySubject,
  getAttendanceSummaryReport,
  deleteAttendanceRecord,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').post(markAttendance).get(getAttendanceRecords);
router.get('/summary', getAttendanceSummaryReport);
router.get('/student/:studentId', validateObjectId('studentId'), getAttendanceByStudent);
router.get('/subject/:subjectId', validateObjectId('subjectId'), getAttendanceBySubject);
router.delete('/:id', validateObjectId('id'), deleteAttendanceRecord);

module.exports = router;
