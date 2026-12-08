const mongoose = require('mongoose');
const Game = require('../models/Game');
const Puzzle = require('../models/Puzzle');

const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const MAX_HINTS = 3;

// Helper to deep-copy a 9x9 board
function cloneBoard(grid) {
  return grid.map((row) => [...row]);
}

// Helper to validate that a board is a 9x9 array of integers from 0 to 9
function isValidBoard(board) {
  if (!Array.isArray(board) || board.length !== 9) return false;
  return board.every(
    (row) =>
      Array.isArray(row) &&
      row.length === 9 &&
      row.every((cell) => Number.isInteger(cell) && cell >= 0 && cell <= 9)
  );
}

// Helper to ensure original fixed puzzle cells were not modified by the client
function preservesFixedCells(initialBoard, submittedBoard) {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (initialBoard[r][c] !== 0 && submittedBoard[r][c] !== initialBoard[r][c]) {
        return false;
      }
    }
  }
  return true;
}

// Helper to load a game and verify it belongs to the logged-in user
async function findOwnedGame(gameId, userId) {
  if (!mongoose.Types.ObjectId.isValid(gameId)) {
    return { errorStatus: 400, errorMessage: 'Invalid game ID.' };
  }

  const game = await Game.findById(gameId);
  if (!game) {
    return { errorStatus: 404, errorMessage: 'Game not found.' };
  }

  if (game.userId.toString() !== userId.toString()) {
    return {
      errorStatus: 403,
      errorMessage: 'You do not have permission to access this game.',
    };
  }

  return { game };
}

// POST /api/games
// Creates a new game with a random puzzle for the chosen difficulty
async function createGame(req, res) {
  try {
    const difficulty = (req.body.difficulty || 'easy').toLowerCase();

    if (!VALID_DIFFICULTIES.includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: 'Difficulty must be easy, medium, or hard.',
      });
    }

    // Fetch matching puzzles WITHOUT their private solutions
    const matchingPuzzles = await Puzzle.find({ difficulty }).select('_id difficulty puzzle');
    if (matchingPuzzles.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No puzzles available for difficulty: ${difficulty}`,
      });
    }

    const randomPuzzle =
      matchingPuzzles[Math.floor(Math.random() * matchingPuzzles.length)];

    const newGame = await Game.create({
      userId: req.user._id, // Always taken from the verified JWT
      puzzleId: randomPuzzle._id,
      currentBoard: cloneBoard(randomPuzzle.puzzle),
      difficulty: randomPuzzle.difficulty,
      timeTaken: 0,
      hintsUsed: 0,
      status: 'in-progress',
    });

    return res.status(201).json({
      success: true,
      message: 'New game created.',
      data: {
        _id: newGame._id,
        puzzleId: newGame.puzzleId,
        difficulty: newGame.difficulty,
        initialBoard: randomPuzzle.puzzle,
        currentBoard: newGame.currentBoard,
        timeTaken: newGame.timeTaken,
        hintsUsed: newGame.hintsUsed,
        status: newGame.status,
        startedAt: newGame.startedAt,
        completedAt: newGame.completedAt,
      },
    });
  } catch (error) {
    console.error('Create game error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to create a new game.',
    });
  }
}

// GET /api/games/:id
// Returns one game owned by the logged-in user (without puzzle solution)
async function getGameById(req, res) {
  try {
    const { game, errorStatus, errorMessage } = await findOwnedGame(
      req.params.id,
      req.user._id
    );
    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    const puzzle = await Puzzle.findById(game.puzzleId).select('puzzle difficulty');
    if (!puzzle) {
      return res.status(404).json({
        success: false,
        message: 'Original puzzle for this game could not be found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        _id: game._id,
        puzzleId: game.puzzleId,
        difficulty: game.difficulty,
        initialBoard: puzzle.puzzle,
        currentBoard: game.currentBoard,
        timeTaken: game.timeTaken,
        hintsUsed: game.hintsUsed,
        status: game.status,
        startedAt: game.startedAt,
        completedAt: game.completedAt,
      },
    });
  } catch (error) {
    console.error('Get game by ID error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load game.',
    });
  }
}

// PUT /api/games/:id
// Saves board progress, elapsed time, or restarts the game
async function updateGame(req, res) {
  try {
    const { game, errorStatus, errorMessage } = await findOwnedGame(
      req.params.id,
      req.user._id
    );
    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    const puzzle = await Puzzle.findById(game.puzzleId).select('puzzle');
    if (!puzzle) {
      return res.status(404).json({
        success: false,
        message: 'Original puzzle not found.',
      });
    }

    // Support clean restart back to the original starting board
    if (req.body.restart === true) {
      game.currentBoard = cloneBoard(puzzle.puzzle);
      game.timeTaken = 0;
      game.hintsUsed = 0;
      game.status = 'in-progress';
      game.completedAt = null;
      game.markModified('currentBoard');
      await game.save();

      return res.status(200).json({
        success: true,
        message: 'Game restarted.',
        data: {
          _id: game._id,
          difficulty: game.difficulty,
          initialBoard: puzzle.puzzle,
          currentBoard: game.currentBoard,
          timeTaken: game.timeTaken,
          hintsUsed: game.hintsUsed,
          status: game.status,
          startedAt: game.startedAt,
          completedAt: game.completedAt,
        },
      });
    }

    if (game.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Completed games cannot be edited.',
      });
    }

    const { currentBoard, timeTaken, status } = req.body;

    if (currentBoard !== undefined) {
      if (!isValidBoard(currentBoard)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid board format. Must be a 9x9 grid of numbers 0-9.',
        });
      }

      if (!preservesFixedCells(puzzle.puzzle, currentBoard)) {
        return res.status(400).json({
          success: false,
          message: 'Original puzzle numbers cannot be changed.',
        });
      }

      game.currentBoard = currentBoard;
      game.markModified('currentBoard');
    }

    if (timeTaken !== undefined) {
      const parsedTime = Number(timeTaken);
      if (!Number.isFinite(parsedTime) || parsedTime < 0) {
        return res.status(400).json({
          success: false,
          message: 'timeTaken must be a non-negative number of seconds.',
        });
      }
      game.timeTaken = Math.floor(parsedTime);
    }

    if (status !== undefined) {
      if (!['in-progress', 'abandoned'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status can only be updated to in-progress or abandoned here.',
        });
      }
      game.status = status;
    }

    await game.save();

    return res.status(200).json({
      success: true,
      message: 'Game progress saved.',
      data: {
        _id: game._id,
        difficulty: game.difficulty,
        initialBoard: puzzle.puzzle,
        currentBoard: game.currentBoard,
        timeTaken: game.timeTaken,
        hintsUsed: game.hintsUsed,
        status: game.status,
        startedAt: game.startedAt,
        completedAt: game.completedAt,
      },
    });
  } catch (error) {
    console.error('Update game error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to save game progress.',
    });
  }
}

// POST /api/games/:id/hint
// Reveals the correct value for one selected empty cell (max 3 hints per game)
async function requestHint(req, res) {
  try {
    const { game, errorStatus, errorMessage } = await findOwnedGame(
      req.params.id,
      req.user._id
    );
    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    if (game.status !== 'in-progress') {
      return res.status(400).json({
        success: false,
        message: 'Hints are only available for games in progress.',
      });
    }

    if (game.hintsUsed >= MAX_HINTS) {
      return res.status(400).json({
        success: false,
        message: 'Hint limit reached. You can use at most 3 hints per game.',
      });
    }

    const { row, col } = req.body;
    if (
      !Number.isInteger(row) ||
      !Number.isInteger(col) ||
      row < 0 ||
      row > 8 ||
      col < 0 ||
      col > 8
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid cell (row and col between 0 and 8).',
      });
    }

    // Explicitly select private `solution` on the backend only
    const puzzle = await Puzzle.findById(game.puzzleId).select('puzzle +solution');
    if (!puzzle) {
      return res.status(404).json({
        success: false,
        message: 'Puzzle data not found.',
      });
    }

    // Do not allow hints on fixed cells or cells the player already filled
    if (puzzle.puzzle[row][col] !== 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot use a hint on a fixed original cell.',
      });
    }

    if (game.currentBoard[row][col] !== 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot use a hint on a cell that already has a number.',
      });
    }

    const correctValue = puzzle.solution[row][col];
    game.currentBoard[row][col] = correctValue;
    game.hintsUsed += 1;
    game.markModified('currentBoard');
    await game.save();

    return res.status(200).json({
      success: true,
      message: 'Hint applied.',
      data: {
        row,
        col,
        value: correctValue,
        hintsUsed: game.hintsUsed,
        hintsRemaining: MAX_HINTS - game.hintsUsed,
        currentBoard: game.currentBoard,
      },
    });
  } catch (error) {
    console.error('Request hint error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to get a hint.',
    });
  }
}

// POST /api/games/:id/submit
// Validates either current entries (mode: 'check') or the complete board (mode: 'submit')
// Never reveals the private solution on failure.
async function submitGame(req, res) {
  try {
    const { game, errorStatus, errorMessage } = await findOwnedGame(
      req.params.id,
      req.user._id
    );
    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    const { board, timeTaken, mode = 'submit' } = req.body;
    const boardToCheck = board || game.currentBoard;

    if (!isValidBoard(boardToCheck)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid board submitted.',
      });
    }

    // Explicitly select private `solution` on the backend only
    const puzzle = await Puzzle.findById(game.puzzleId).select('puzzle +solution');
    if (!puzzle) {
      return res.status(404).json({
        success: false,
        message: 'Puzzle data not found.',
      });
    }

    if (!preservesFixedCells(puzzle.puzzle, boardToCheck)) {
      return res.status(400).json({
        success: false,
        message: 'Original puzzle numbers cannot be modified.',
      });
    }

    // Save latest board and elapsed time
    game.currentBoard = boardToCheck;
    game.markModified('currentBoard');
    if (timeTaken !== undefined && Number.isFinite(Number(timeTaken)) && Number(timeTaken) >= 0) {
      game.timeTaken = Math.floor(Number(timeTaken));
    }

    // Compare filled cells against the private solution
    const wrongCells = [];
    let emptyCount = 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = boardToCheck[r][c];
        if (val === 0) {
          emptyCount++;
        } else if (val !== puzzle.solution[r][c]) {
          wrongCells.push({ row: r, col: c });
        }
      }
    }

    // Mode 1: Check current entries (without requiring all 81 cells to be filled)
    if (mode === 'check' && emptyCount > 0) {
      await game.save();
      return res.status(200).json({
        success: true,
        data: {
          isCorrect: false,
          hasErrors: wrongCells.length > 0,
          wrongCells,
          emptyCount,
          status: game.status,
          message:
            wrongCells.length > 0
              ? `Found ${wrongCells.length} incorrect cell(s) (highlighted in red).`
              : 'All filled entries so far are correct! Keep going.',
        },
      });
    }

    // Mode 2: Complete board submission
    if (emptyCount > 0) {
      await game.save();
      return res.status(400).json({
        success: false,
        message: `Please fill all 81 cells before submitting (${emptyCount} empty cell(s) left).`,
        data: {
          isCorrect: false,
          wrongCells,
          emptyCount,
        },
      });
    }

    if (wrongCells.length > 0) {
      await game.save();
      return res.status(200).json({
        success: true,
        data: {
          isCorrect: false,
          hasErrors: true,
          wrongCells,
          status: game.status,
          message: `Not quite right yet — ${wrongCells.length} cell(s) are incorrect. Try again!`,
        },
      });
    }

    // All 81 cells match the private solution!
    game.status = 'completed';
    game.completedAt = new Date();
    await game.save();

    return res.status(200).json({
      success: true,
      data: {
        isCorrect: true,
        hasErrors: false,
        wrongCells: [],
        status: game.status,
        timeTaken: game.timeTaken,
        completedAt: game.completedAt,
        message: 'Congratulations! You solved the Sudoku puzzle!',
      },
    });
  } catch (error) {
    console.error('Submit game error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to validate the board.',
    });
  }
}

// GET /api/games
// Returns the logged-in user's game history, newest first
async function getGames(req, res) {
  try {
    const games = await Game.find({ userId: req.user._id })
      .select('_id difficulty status timeTaken hintsUsed startedAt completedAt')
      .sort({ startedAt: -1 });

    return res.status(200).json({
      success: true,
      data: games,
    });
  } catch (error) {
    console.error('Get games error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load game history.',
    });
  }
}

// GET /api/games/stats
// Calculates personal statistics from the logged-in user's game records
async function getGameStats(req, res) {
  try {
    const games = await Game.find({ userId: req.user._id }).select(
      'difficulty status timeTaken'
    );

    const totalGames = games.length;
    const completedList = games.filter((g) => g.status === 'completed');
    const completedGames = completedList.length;
    const unfinishedGames = totalGames - completedGames;

    const completedByDifficulty = {
      easy: 0,
      medium: 0,
      hard: 0,
    };

    let bestTime = null;
    let totalCompletedTime = 0;

    for (const game of completedList) {
      if (completedByDifficulty[game.difficulty] !== undefined) {
        completedByDifficulty[game.difficulty] += 1;
      }

      const time = Number(game.timeTaken) || 0;
      totalCompletedTime += time;

      if (bestTime === null || time < bestTime) {
        bestTime = time;
      }
    }

    const averageTime =
      completedGames > 0 ? Math.round(totalCompletedTime / completedGames) : null;

    return res.status(200).json({
      success: true,
      data: {
        totalGames,
        completedGames,
        unfinishedGames,
        bestTime,
        averageTime,
        completedByDifficulty,
      },
    });
  } catch (error) {
    console.error('Get game stats error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to calculate statistics.',
    });
  }
}

// DELETE /api/games/:id
// Permanently deletes one game record owned by the logged-in user
async function deleteGame(req, res) {
  try {
    const { game, errorStatus, errorMessage } = await findOwnedGame(
      req.params.id,
      req.user._id
    );
    if (errorStatus) {
      return res.status(errorStatus).json({ success: false, message: errorMessage });
    }

    await game.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Game record deleted.',
    });
  } catch (error) {
    console.error('Delete game error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete game record.',
    });
  }
}

module.exports = {
  createGame,
  getGames,
  getGameStats,
  getGameById,
  updateGame,
  requestHint,
  submitGame,
  deleteGame,
};
