const express = require('express');
const {
  createSubject,
  getAllSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
} = require('../controllers/subjectController');
const { protect } = require('../middleware/authMiddleware');
const { validateObjectId, validateSubjectInput } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').post(validateSubjectInput, createSubject).get(getAllSubjects);

router
  .route('/:id')
  .get(validateObjectId('id'), getSubjectById)
  .put(validateObjectId('id'), validateSubjectInput, updateSubject)
  .delete(validateObjectId('id'), deleteSubject);

module.exports = router;
