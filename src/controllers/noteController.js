import Note from '../models/Note.js';

// @desc    Create a new note
// @route   POST /api/notes
// @access  Private
export const createNote = async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, error: 'Please add a title and content' });
    }

    const note = await Note.create({
      title,
      content,
      user: req.user._id,
    });

    return res.status(201).json({
      success: true,
      data: note,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get all user's notes (filterable by archive/delete status)
// @route   GET /api/notes
// @access  Private
export const getNotes = async (req, res) => {
  try {
    const isArchivedQuery = req.query.archived === 'true';
    const isDeletedQuery = req.query.deleted === 'true';

    // Build filter query: must belong to user, matching soft-delete and archive queries
    const filter = {
      user: req.user._id,
      isDeleted: isDeletedQuery,
    };

    if (!isDeletedQuery) {
      // If asking for soft-deleted, we don't care about archive status, otherwise check archive status
      filter.isArchived = isArchivedQuery;
    }

    // Fetch notes and populate owner's profile details (Mongoose populate)
    const notes = await Note.find(filter).populate('user', 'name email');

    return res.json({
      success: true,
      count: notes.length,
      data: notes,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get single note (with owner populated)
// @route   GET /api/notes/:id
// @access  Private
export const getSingleNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id).populate('user', 'name email');

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Access control check: Must be owner
    if (note.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to access this note' });
    }

    // Check if soft deleted
    if (note.isDeleted) {
      return res.status(404).json({ success: false, error: 'Note is in trash. Restore it first.' });
    }

    return res.json({
      success: true,
      data: note,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Update a note
// @route   PUT /api/notes/:id
// @access  Private
export const updateNote = async (req, res) => {
  try {
    let note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Access control check: Must be owner
    if (note.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to update this note' });
    }

    if (note.isDeleted) {
      return res.status(400).json({ success: false, error: 'Cannot update a soft-deleted note' });
    }

    const { title, content } = req.body;

    note = await Note.findByIdAndUpdate(
      req.params.id,
      { title, content },
      { new: true, runValidators: true }
    );

    return res.json({
      success: true,
      data: note,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Archive / Unarchive a note
// @route   PUT /api/notes/:id/archive
// @access  Private
export const toggleArchiveNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Access control check: Must be owner
    if (note.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to access this note' });
    }

    if (note.isDeleted) {
      return res.status(400).json({ success: false, error: 'Cannot archive a soft-deleted note' });
    }

    note.isArchived = !note.isArchived;
    await note.save();

    return res.json({
      success: true,
      message: `Note ${note.isArchived ? 'archived' : 'unarchived'} successfully`,
      data: note,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Soft-delete note (Trash)
// @route   DELETE /api/notes/:id
// @access  Private
export const softDeleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Access control check: Must be owner
    if (note.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to delete this note' });
    }

    if (note.isDeleted) {
      return res.status(400).json({ success: false, error: 'Note is already soft-deleted' });
    }

    note.isDeleted = true;
    note.deletedAt = new Date();
    await note.save();

    return res.json({
      success: true,
      message: 'Note moved to trash',
      data: note,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Restore soft-deleted note
// @route   PUT /api/notes/:id/restore
// @access  Private
export const restoreNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Access control check: Must be owner
    if (note.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to restore this note' });
    }

    if (!note.isDeleted) {
      return res.status(400).json({ success: false, error: 'Note is not soft-deleted' });
    }

    note.isDeleted = false;
    note.deletedAt = null;
    await note.save();

    return res.json({
      success: true,
      message: 'Note restored from trash successfully',
      data: note,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Delete note permanently
// @route   DELETE /api/notes/:id/permanent
// @access  Private
export const deleteNotePermanently = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ success: false, error: 'Note not found' });
    }

    // Access control check: Must be owner
    if (note.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Not authorized to delete this note' });
    }

    await note.deleteOne();

    return res.json({
      success: true,
      message: 'Note permanently deleted',
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
