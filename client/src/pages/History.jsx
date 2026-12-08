import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatTime } from '../components/Timer';
import { deleteGame, getGames } from '../services/gameService';

export default function History() {
  const [games, setGames] = useState([]);
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contextMenu, setContextMenu] = useState(null);

  useEffect(() => {
    async function loadHistory() {
      try {
        setLoading(true);
        setError('');
        const response = await getGames();
        setGames(response.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Failed to load your game history.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  // Close the right-click menu when clicking anywhere else or pressing Escape
  useEffect(() => {
    function closeMenu() {
      setContextMenu(null);
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setContextMenu(null);
      }
    }

    window.addEventListener('click', closeMenu);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function handleRowContextMenu(event, gameId) {
    event.preventDefault();
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      gameId,
    });
  }

  async function handleDeleteRecord(gameId) {
    setContextMenu(null);
    try {
      setError('');
      await deleteGame(gameId);
      setGames((prev) => prev.filter((game) => game._id !== gameId));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete game record.'
      );
    }
  }

  const filteredGames =
    filterDifficulty === 'all'
      ? games
      : games.filter((game) => game.difficulty === filterDifficulty);

  return (
    <div className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Game History</h1>
            <p>
              Review your completed puzzles or resume unfinished games. Right-click any record to delete it.
            </p>
          </div>
          <Link to="/game" className="btn btn-primary">
            Start New Game
          </Link>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {/* Difficulty Filter Buttons */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
          {['all', 'easy', 'medium', 'hard'].map((level) => (
            <button
              key={level}
              type="button"
              className={`btn btn-sm ${
                filterDifficulty === level ? 'btn-primary' : 'btn-secondary'
              }`}
              onClick={() => setFilterDifficulty(level)}
              style={{ textTransform: 'capitalize' }}
            >
              {level}
            </button>
          ))}
        </div>

        <div className="card">
          {loading ? (
            <div className="empty-state">
              <p>Loading game history...</p>
            </div>
          ) : filteredGames.length === 0 ? (
            <div className="empty-state">
              <p>
                {games.length === 0
                  ? 'You have not played any saved games yet.'
                  : `No ${filterDifficulty} games found.`}
              </p>
              <Link to="/game" className="btn btn-primary btn-sm">
                Play a Puzzle
              </Link>
            </div>
          ) : (
            <div className="table-container">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Difficulty</th>
                    <th>Status</th>
                    <th>Completion Time</th>
                    <th>Hints Used</th>
                    <th>Date Played</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGames.map((game) => (
                    <tr
                      key={game._id}
                      onContextMenu={(event) => handleRowContextMenu(event, game._id)}
                      title="Right-click to delete this record"
                    >
                      <td>
                        <span className={`badge badge-${game.difficulty}`}>
                          {game.difficulty}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${game.status}`}>
                          {game.status}
                        </span>
                      </td>
                      <td>{formatTime(game.timeTaken)}</td>
                      <td>{game.hintsUsed} / 3</td>
                      <td>{new Date(game.startedAt).toLocaleString()}</td>
                      <td>
                        {game.status === 'in-progress' ? (
                          <Link
                            to={`/game/${game._id}`}
                            className="btn btn-primary btn-sm"
                          >
                            Resume
                          </Link>
                        ) : (
                          <Link
                            to={`/game/${game._id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            View
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Right-click Delete Context Menu */}
      {contextMenu && (
        <div
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="context-menu-item"
            onClick={() => handleDeleteRecord(contextMenu.gameId)}
          >
            Delete Record
          </button>
        </div>
      )}
    </div>
  );
}
