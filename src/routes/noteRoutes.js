import express from 'express';
import {
  createNote,
  getNotes,
  getSingleNote,
  updateNote,
  toggleArchiveNote,
  softDeleteNote,
  restoreNote,
  deleteNotePermanently,
} from '../controllers/noteController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Apply auth protect middleware to all note routes
router.use(protect);

router.route('/')
  .post(createNote)
  .get(getNotes);

router.route('/:id')
  .get(getSingleNote)
  .put(updateNote)
  .delete(softDeleteNote);

router.put('/:id/archive', toggleArchiveNote);
router.put('/:id/restore', restoreNote);
router.delete('/:id/permanent', deleteNotePermanently);

export default router;
