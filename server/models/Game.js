const mongoose = require('mongoose');

// Game schema: links a User to a Puzzle and stores their live progress.
const gameSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  puzzleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Puzzle',
    required: true,
  },
  currentBoard: {
    type: [[Number]],
    required: true,
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['easy', 'medium', 'hard'],
  },
  timeTaken: {
    type: Number,
    default: 0,
    min: 0,
  },
  hintsUsed: {
    type: Number,
    default: 0,
    min: 0,
    max: 3,
  },
  status: {
    type: String,
    enum: ['in-progress', 'completed', 'abandoned'],
    default: 'in-progress',
  },
  startedAt: {
    type: Date,
    default: Date.now,
  },
  completedAt: {
    type: Date,
    default: null,
  },
});

module.exports = mongoose.model('Game', gameSchema);
