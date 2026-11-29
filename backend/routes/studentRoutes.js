const express = require('express');
const {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectId, validateStudentInput } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').post(validateStudentInput, createStudent).get(getAllStudents);

router
  .route('/:id')
  .get(validateObjectId('id'), getStudentById)
  .put(validateObjectId('id'), validateStudentInput, updateStudent)
  .delete(validateObjectId('id'), deleteStudent);

module.exports = router;
