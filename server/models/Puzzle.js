const mongoose = require('mongoose');

// Helper validator to confirm a board is a valid 9x9 grid of numbers (0-9)
function isValidNineByNineGrid(grid) {
  if (!Array.isArray(grid) || grid.length !== 9) return false;
  return grid.every(
    (row) =>
      Array.isArray(row) &&
      row.length === 9 &&
      row.every((cell) => typeof cell === 'number' && cell >= 0 && cell <= 9)
  );
}

// Puzzle schema: stores predefined 9x9 Sudoku puzzles and their private solutions.
const puzzleSchema = new mongoose.Schema({
  difficulty: {
    type: String,
    required: true,
    enum: ['easy', 'medium', 'hard'],
  },
  puzzle: {
    type: [[Number]],
    required: true,
    validate: {
      validator: isValidNineByNineGrid,
      message: 'Puzzle must be a 9x9 grid of numbers between 0 and 9.',
    },
  },
  solution: {
    type: [[Number]],
    required: true,
    // Never include the solution in queries unless backend code explicitly asks for it
    select: false,
    validate: {
      validator: isValidNineByNineGrid,
      message: 'Solution must be a 9x9 grid of numbers between 1 and 9.',
    },
  },
});

module.exports = mongoose.model('Puzzle', puzzleSchema);
