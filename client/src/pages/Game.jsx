import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import SudokuBoard from '../components/SudokuBoard';
import NumberPad from '../components/NumberPad';
import Timer from '../components/Timer';
import {
  createGame,
  getGameById,
  requestHint,
  submitGame,
  updateGame,
} from '../services/gameService';

const MAX_HINTS = 3;

// Empty 9x9 grid shown before the user clicks "Play" on a brand-new game
function createEmptyBoard() {
  return Array.from({ length: 9 }, () => Array(9).fill(0));
}

function cloneBoard(grid) {
  return grid.map((row) => [...row]);
}

// Finds all cells that break Sudoku rules (two or more identical digits in
// the same row, same column, or same 3x3 box). Highlights BOTH conflicting cells red.
function findRuleConflicts(grid) {
  if (!grid) return [];
  const conflicts = new Set();

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const value = grid[r][c];
      if (value === 0) continue;

      // Check same row and same column
      for (let i = 0; i < 9; i++) {
        if (i !== c && grid[r][i] === value) {
          conflicts.add(`${r}-${c}`);
          conflicts.add(`${r}-${i}`);
        }
        if (i !== r && grid[i][c] === value) {
          conflicts.add(`${r}-${c}`);
          conflicts.add(`${i}-${c}`);
        }
      }

      // Check same 3x3 box
      const boxStartRow = Math.floor(r / 3) * 3;
      const boxStartCol = Math.floor(c / 3) * 3;
      for (let br = boxStartRow; br < boxStartRow + 3; br++) {
        for (let bc = boxStartCol; bc < boxStartCol + 3; bc++) {
          if ((br !== r || bc !== c) && grid[br][bc] === value) {
            conflicts.add(`${r}-${c}`);
            conflicts.add(`${br}-${bc}`);
          }
        }
      }
    }
  }

  return Array.from(conflicts);
}

// Returns digits (1-9) that are already validly placed in all 9 rows and all 9 columns
function findCompletedNumbers(grid) {
  if (!grid) return [];
  const completed = [];

  for (let num = 1; num <= 9; num++) {
    const rowsWithNum = new Set();
    const colsWithNum = new Set();
    let count = 0;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === num) {
          count++;
          rowsWithNum.add(r);
          colsWithNum.add(c);
        }
      }
    }

    if (count === 9 && rowsWithNum.size === 9 && colsWithNum.size === 9) {
      completed.push(num);
    }
  }

  return completed;
}

export default function Game() {
  const { id: gameIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const requestedDifficulty = ['easy', 'medium', 'hard'].includes(
    searchParams.get('difficulty')
  )
    ? searchParams.get('difficulty')
    : 'easy';

  const [gameId, setGameId] = useState(gameIdParam || null);
  const [difficulty, setDifficulty] = useState(requestedDifficulty);
  const [newGameDifficulty, setNewGameDifficulty] = useState(requestedDifficulty);
  const [initialBoard, setInitialBoard] = useState(() => createEmptyBoard());
  const [board, setBoard] = useState(() => createEmptyBoard());
  const [selectedCell, setSelectedCell] = useState(null);
  const [serverWrongCells, setServerWrongCells] = useState([]);
  const [hintedCells, setHintedCells] = useState([]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [loading, setLoading] = useState(Boolean(gameIdParam));
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' });

  // Refs prevent duplicate fetches right after creating a game and keep latest values for saving
  const justCreatedIdRef = useRef(null);
  const secondsRef = useRef(0);
  const boardRef = useRef(board);
  const gameIdRef = useRef(gameId);
  const isCompletedRef = useRef(isCompleted);
  const hasStartedRef = useRef(hasStarted);

  useEffect(() => {
    secondsRef.current = seconds;
  }, [seconds]);

  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  useEffect(() => {
    gameIdRef.current = gameId;
  }, [gameId]);

  useEffect(() => {
    isCompletedRef.current = isCompleted;
  }, [isCompleted]);

  useEffect(() => {
    hasStartedRef.current = hasStarted;
  }, [hasStarted]);

  // Auto-hide status notifications after 3.5 seconds (keep victory banner until dismissed)
  useEffect(() => {
    if (!statusMessage.text || isCompleted) return undefined;

    const timeoutId = setTimeout(() => {
      setStatusMessage({ type: '', text: '' });
    }, 3500);

    return () => clearTimeout(timeoutId);
  }, [statusMessage, isCompleted]);

  // Apply loaded game data from the backend into React state
  function applyGameData(gameData, startImmediately) {
    setGameId(gameData._id);
    setDifficulty(gameData.difficulty);
    setNewGameDifficulty(gameData.difficulty);
    setInitialBoard(cloneBoard(gameData.initialBoard));
    setBoard(cloneBoard(gameData.currentBoard));
    setHintsUsed(gameData.hintsUsed || 0);
    setSeconds(gameData.timeTaken || 0);
    setIsCompleted(gameData.status === 'completed');
    setHasStarted(startImmediately || gameData.status === 'completed');
    setIsPaused(false);
    setSelectedCell(null);
    setServerWrongCells([]);
    setHintedCells([]);
  }

  // Load an existing game when visiting /game/:id.
  // When visiting /game (no ID), wait until the user clicks the "Play" button
  // so no empty 0-second games are created automatically in History.
  useEffect(() => {
    let cancelled = false;

    async function loadExistingGame() {
      if (!gameIdParam) {
        setGameId(null);
        setDifficulty(requestedDifficulty);
        setNewGameDifficulty(requestedDifficulty);
        setInitialBoard(createEmptyBoard());
        setBoard(createEmptyBoard());
        setHintsUsed(0);
        setSeconds(0);
        setHasStarted(false);
        setIsPaused(false);
        setIsCompleted(false);
        setSelectedCell(null);
        setServerWrongCells([]);
        setHintedCells([]);
        setStatusMessage({ type: '', text: '' });
        setLoading(false);
        return;
      }

      // Skip re-fetching if we literally just created this game on Play click
      if (justCreatedIdRef.current === gameIdParam) {
        justCreatedIdRef.current = null;
        return;
      }

      try {
        setLoading(true);
        setStatusMessage({ type: '', text: '' });
        const response = await getGameById(gameIdParam);
        if (!cancelled) {
          // Wait for user to click Play before starting timer on a resumed game
          applyGameData(response.data, false);
        }
      } catch (err) {
        if (!cancelled) {
          setStatusMessage({
            type: 'error',
            text:
              err.response?.data?.message ||
              'Could not load the Sudoku game. Please try again.',
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadExistingGame();

    return () => {
      cancelled = true;
    };
  }, [gameIdParam, requestedDifficulty]);

  // Save current board and elapsed time to MongoDB
  async function saveProgress(nextBoard, nextSeconds, targetGameId = gameIdRef.current) {
    if (!targetGameId || isCompletedRef.current || !nextBoard) return;
    try {
      await updateGame(targetGameId, {
        currentBoard: nextBoard,
        timeTaken: nextSeconds,
      });
    } catch (error) {
      console.error('Auto-save failed:', error.message);
    }
  }

  // Save final elapsed time when the user leaves the Game page (e.g., clicks History or Dashboard)
  useEffect(() => {
    return () => {
      if (gameIdRef.current && hasStartedRef.current && !isCompletedRef.current) {
        updateGame(gameIdRef.current, {
          currentBoard: boardRef.current,
          timeTaken: secondsRef.current,
        }).catch(() => {});
      }
    };
  }, []);

  // Timer: ticks ONLY after the user clicks "Play", and auto-saves every 3 seconds
  useEffect(() => {
    if (loading || !hasStarted || isPaused || isCompleted || !gameId) return undefined;

    const timerId = setInterval(() => {
      setSeconds((prev) => {
        const next = prev + 1;
        if (next % 3 === 0 && boardRef.current) {
          saveProgress(boardRef.current, next, gameId);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timerId);
  }, [loading, hasStarted, isPaused, isCompleted, gameId]);

  // Clicking the "Play" button on top of the grid starts the game & timer
  async function handleStartPlay() {
    if (busy || isCompleted) return;

    // Resuming an already-loaded game from MongoDB
    if (gameId) {
      setHasStarted(true);
      setIsPaused(false);
      setStatusMessage({ type: '', text: '' });
      return;
    }

    // Creating a brand-new game in MongoDB right when the user clicks Play
    try {
      setBusy(true);
      setStatusMessage({ type: '', text: '' });
      const response = await createGame(difficulty);
      justCreatedIdRef.current = response.data._id;
      applyGameData(response.data, true);
      navigate(`/game/${response.data._id}`, { replace: true });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to start a new game.',
      });
    } finally {
      setBusy(false);
    }
  }

  // Enter a digit (1-9) or erase (0) in the selected editable cell
  function updateSelectedCell(value) {
    if (!selectedCell || !hasStarted || isPaused || isCompleted) return;

    const { row, col } = selectedCell;

    if (initialBoard[row][col] !== 0) {
      setStatusMessage({
        type: 'info',
        text: 'Original puzzle numbers cannot be edited.',
      });
      return;
    }

    // Do not allow placing a number that is already completed across all 9 rows and columns
    if (value !== 0 && board[row][col] !== value) {
      const doneNumbers = findCompletedNumbers(board);
      if (doneNumbers.includes(value)) {
        setStatusMessage({
          type: 'info',
          text: `Number ${value} is already completed on all rows and columns.`,
        });
        return;
      }
    }

    const updatedBoard = cloneBoard(board);
    updatedBoard[row][col] = value;
    setBoard(updatedBoard);
    setServerWrongCells([]);

    // Check immediately for duplicate numbers in the same row, column, or 3x3 box
    const liveConflicts = findRuleConflicts(updatedBoard);
    if (liveConflicts.length > 0 && value !== 0) {
      setStatusMessage({
        type: 'error',
        text: 'Duplicate number in the same row, column, or 3×3 box!',
      });
    } else {
      setStatusMessage({ type: '', text: '' });
    }

    // Save the updated board and current elapsed time immediately
    saveProgress(updatedBoard, secondsRef.current);
  }

  // Keyboard controls: 1-9 to fill, Backspace/Delete to erase, Arrow keys to move
  useEffect(() => {
    function handleKeyDown(event) {
      if (loading || !hasStarted || isPaused || isCompleted) return;

      if (event.key >= '1' && event.key <= '9') {
        updateSelectedCell(Number(event.key));
      } else if (event.key === 'Backspace' || event.key === 'Delete' || event.key === '0') {
        updateSelectedCell(0);
      } else if (
        selectedCell &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)
      ) {
        event.preventDefault();
        let { row, col } = selectedCell;
        if (event.key === 'ArrowUp') row = (row + 8) % 9;
        if (event.key === 'ArrowDown') row = (row + 1) % 9;
        if (event.key === 'ArrowLeft') col = (col + 8) % 9;
        if (event.key === 'ArrowRight') col = (col + 1) % 9;
        setSelectedCell({ row, col });
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  function handleSelectCell(row, col) {
    if (!hasStarted || isPaused) return;
    setSelectedCell({ row, col });
  }

  async function handleTogglePause() {
    if (!hasStarted || isCompleted) return;
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    if (nextPaused) {
      await saveProgress(board, secondsRef.current);
    }
  }

  // Check current entries OR submit the full board via the backend
  async function handleCheckAnswers(mode = 'check') {
    if (!gameId || !hasStarted || isPaused || isCompleted || busy) return;

    try {
      setBusy(true);
      const response = await submitGame(gameId, board, secondsRef.current, mode);
      const result = response.data;

      if (result.isCorrect) {
        setServerWrongCells([]);
        setIsCompleted(true);
        setStatusMessage({
          type: 'success',
          text: result.message || 'Congratulations! You solved the Sudoku puzzle!',
        });
      } else {
        const wrongKeys = (result.wrongCells || []).map(
          (cell) => `${cell.row}-${cell.col}`
        );
        setServerWrongCells(wrongKeys);
        setStatusMessage({
          type: result.hasErrors ? 'error' : 'info',
          text: result.message,
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to check answers.',
      });
    } finally {
      setBusy(false);
    }
  }

  // Request a server-verified hint for the selected empty cell
  async function handleHint() {
    if (!gameId || !hasStarted || isPaused || isCompleted || busy) return;

    if (hintsUsed >= MAX_HINTS) {
      setStatusMessage({
        type: 'error',
        text: 'You have used all 3 hints for this game.',
      });
      return;
    }

    if (!selectedCell) {
      setStatusMessage({
        type: 'info',
        text: 'Select an empty cell first, then click Hint.',
      });
      return;
    }

    const { row, col } = selectedCell;
    if (initialBoard[row][col] !== 0 || board[row][col] !== 0) {
      setStatusMessage({
        type: 'info',
        text: 'Hints can only be used on empty cells.',
      });
      return;
    }

    try {
      setBusy(true);
      await saveProgress(board, secondsRef.current);

      const response = await requestHint(gameId, row, col);
      const { value, hintsUsed: updatedHints, currentBoard } = response.data;

      setBoard(cloneBoard(currentBoard));
      setHintsUsed(updatedHints);
      setHintedCells((prev) => [...prev, `${row}-${col}`]);
      setServerWrongCells([]);
      setStatusMessage({
        type: 'success',
        text: `Hint applied: ${value} placed at Row ${row + 1}, Column ${col + 1}.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Could not get a hint right now.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleRestart() {
    if (!gameId || busy) return;

    try {
      setBusy(true);
      const response = await updateGame(gameId, { restart: true });
      applyGameData(response.data, true);
      setStatusMessage({
        type: 'info',
        text: 'Puzzle restarted to its original state.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to restart the game.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleNewGame() {
    if (busy) return;

    // If a game is currently running, ask before starting a new puzzle
    if (gameId && hasStarted && !isCompleted) {
      const ok = window.confirm(
        `Start a new ${newGameDifficulty.toUpperCase()} puzzle? Your current game progress is saved.`
      );
      if (!ok) return;
      await saveProgress(board, secondsRef.current);
    }

    setDifficulty(newGameDifficulty);
    navigate(`/game?difficulty=${newGameDifficulty}`, { replace: true });
  }

  if (loading) {
    return (
      <div className="page-section">
        <div className="container">
          <div className="card empty-state">
            <p>Loading your Sudoku puzzle...</p>
          </div>
        </div>
      </div>
    );
  }

  // Combine live duplicate row/col/box conflicts with any server-checked wrong cells
  const liveRuleConflicts = findRuleConflicts(board);
  const allConflictCells = Array.from(
    new Set([...liveRuleConflicts, ...serverWrongCells])
  );
  const completedNumbers = findCompletedNumbers(board);

  const hintsLeft = MAX_HINTS - hintsUsed;
  const controlsDisabled = !hasStarted || isPaused || isCompleted || busy;

  return (
    <div className="game-page">
      {/* Floating dismissible toast notification */}
      {statusMessage.text && (
        <div
          className={`game-toast alert alert-${statusMessage.type || 'info'}`}
          role="status"
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            className="toast-close-btn"
            onClick={() => setStatusMessage({ type: '', text: '' })}
            aria-label="Close message"
          >
            ✕
          </button>
        </div>
      )}

      <div className="game-shell-3col">

        {/* 3-Column Symmetric Layout: Info/Session (left) | Board (center) | Number Pad (right) */}
        <div className="game-layout-3col">
          {/* Left Column: Session Info & Game Controls */}
          <aside className="game-side-card game-col-box game-col-left">
            <div>
              <div className="number-pad-title">Game Status</div>

              <div className="info-row">
                <span>Difficulty</span>
                <span className={`badge badge-${difficulty}`}>{difficulty}</span>
              </div>

              <div className="info-row">
                <span>Timer</span>
                <Timer seconds={seconds} isPaused={!hasStarted || isPaused} />
              </div>

              <div className="info-row">
                <span>Hints</span>
                <span className="hints-badge">
                  {hintsUsed} / {MAX_HINTS}
                </span>
              </div>

              {isCompleted && (
                <div className="info-row">
                  <span>Status</span>
                  <span className="badge badge-completed">Completed</span>
                </div>
              )}

              <hr className="panel-divider" />

              <div className="action-buttons-grid">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleTogglePause}
                  disabled={!hasStarted || isCompleted}
                >
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRestart}
                  disabled={!gameId || busy}
                >
                  Restart
                </button>
              </div>
            </div>

            <div>
              <hr className="panel-divider" />
              <div className="number-pad-title">New Puzzle</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <select
                  className="difficulty-select"
                  value={newGameDifficulty}
                  onChange={(e) => setNewGameDifficulty(e.target.value)}
                  aria-label="Select difficulty"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleNewGame}
                  disabled={busy}
                >
                  New Game
                </button>
              </div>
            </div>
          </aside>

          {/* Center Column: 9x9 Sudoku Board */}
          <SudokuBoard
            initialBoard={initialBoard}
            board={board}
            selectedCell={selectedCell}
            onSelectCell={handleSelectCell}
            conflictCells={allConflictCells}
            hintedCells={hintedCells}
            isPaused={isPaused}
            onResume={handleTogglePause}
            showPlayOverlay={!hasStarted && !isCompleted}
            playOverlayText={
              gameId
                ? 'Click Play to resume your saved game and timer.'
                : `Ready for a ${difficulty} puzzle? Click Play to start the timer.`
            }
            onPlay={handleStartPlay}
            playBusy={busy}
          />

          {/* Right Column: Number Pad & Validation */}
          <aside className="game-side-card game-col-box">
            <NumberPad
              onNumberClick={(num) => updateSelectedCell(num)}
              onErase={() => updateSelectedCell(0)}
              onHint={handleHint}
              hintsLeft={hintsLeft}
              disabled={controlsDisabled}
              completedNumbers={completedNumbers}
            />

            <div>
              <hr className="panel-divider" />
              <div className="action-buttons-grid">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleCheckAnswers('check')}
                  disabled={controlsDisabled}
                >
                  Check
                </button>
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => handleCheckAnswers('submit')}
                  disabled={controlsDisabled}
                >
                  Submit
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
