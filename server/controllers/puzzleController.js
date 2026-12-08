const Puzzle = require('../models/Puzzle');
const predefinedPuzzles = require('../data/puzzles');

// Seeds predefined puzzles into MongoDB if the Puzzle collection is empty
async function seedPuzzlesIfEmpty() {
  try {
    const count = await Puzzle.countDocuments();
    if (count === 0) {
      await Puzzle.insertMany(predefinedPuzzles);
      console.log(`Seeded ${predefinedPuzzles.length} Sudoku puzzles into MongoDB.`);
    }
  } catch (error) {
    console.error('Error seeding puzzles:', error.message);
  }
}

// GET /api/puzzles/random?difficulty=easy
// Returns a random puzzle WITHOUT its solution
async function getRandomPuzzle(req, res) {
  try {
    const difficulty = (req.query.difficulty || 'easy').toLowerCase();
    const validDifficulties = ['easy', 'medium', 'hard'];

    if (!validDifficulties.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: 'Difficulty must be easy, medium, or hard.',
      });
    }

    // Because `solution` has `select: false` in the schema, it is automatically excluded.
    // We also explicitly select only `_id`, `difficulty`, and `puzzle` for extra safety.
    const matchingPuzzles = await Puzzle.find({ difficulty }).select('_id difficulty puzzle');

    if (matchingPuzzles.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No puzzles found for difficulty: ${difficulty}`,
      });
    }

    const randomIndex = Math.floor(Math.random() * matchingPuzzles.length);
    const selectedPuzzle = matchingPuzzles[randomIndex];

    return res.status(200).json({
      success: true,
      data: {
        id: selectedPuzzle._id,
        difficulty: selectedPuzzle.difficulty,
        puzzle: selectedPuzzle.puzzle,
      },
    });
  } catch (error) {
    console.error('Error fetching random puzzle:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load puzzle.',
    });
  }
}

module.exports = {
  seedPuzzlesIfEmpty,
  getRandomPuzzle,
};
