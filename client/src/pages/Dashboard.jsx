import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatTime } from '../components/Timer';
import { deleteGame, getGames, getGameStats } from '../services/gameService';

const DEFAULT_STATS = {
  totalGames: 0,
  completedGames: 0,
  unfinishedGames: 0,
  bestTime: null,
  averageTime: null,
  completedByDifficulty: { easy: 0, medium: 0, hard: 0 },
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedDifficulty, setSelectedDifficulty] = useState('easy');
  const [stats, setStats] = useState(DEFAULT_STATS);
  const [recentGames, setRecentGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contextMenu, setContextMenu] = useState(null);

  async function loadDashboardData() {
    try {
      setLoading(true);
      setError('');

      const [statsRes, gamesRes] = await Promise.all([
        getGameStats(),
        getGames(),
      ]);

      setStats(statsRes.data || DEFAULT_STATS);
      setRecentGames((gamesRes.data || []).slice(0, 5));
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    function closeMenu() {
      setContextMenu(null);
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setContextMenu(null);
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
      await loadDashboardData();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete game record.'
      );
    }
  }

  function handleStartNewGame() {
    navigate(`/game?difficulty=${selectedDifficulty}`);
  }

  return (
    <div className="page-section">
      <div className="container dash-wrap">
        {/* 1. Clean Header + Inline Start Game Controls */}
        <header className="dash-header">
          <div>
            <h1>Welcome, {user ? user.name : 'Player'}</h1>
            <p className="dash-subtitle">Pick a difficulty and start solving.</p>
          </div>

          <div className="dash-start-bar">
            <div className="segmented-control" role="group" aria-label="Select difficulty">
              {['easy', 'medium', 'hard'].map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`segmented-btn ${
                    selectedDifficulty === level ? 'active' : ''
                  }`}
                  onClick={() => setSelectedDifficulty(level)}
                >
                  {level}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleStartNewGame}
            >
              New Game
            </button>
          </div>
        </header>

        {error && <div className="alert alert-error">{error}</div>}

        {/* 2. Single Unified Stats Strip */}
        <section className="dash-stats-strip">
          <div className="dash-stat-item">
            <span className="dash-stat-label">Games Played</span>
            <strong className="dash-stat-value">
              {loading ? '—' : stats.totalGames}
            </strong>
          </div>

          <div className="dash-stat-item">
            <span className="dash-stat-label">Completed</span>
            <strong className="dash-stat-value">
              {loading ? '—' : stats.completedGames}
            </strong>
          </div>

          <div className="dash-stat-item">
            <span className="dash-stat-label">Best Time</span>
            <strong className="dash-stat-value">
              {loading
                ? '—'
                : stats.bestTime !== null
                ? formatTime(stats.bestTime)
                : '--:--'}
            </strong>
          </div>

          <div className="dash-stat-item">
            <span className="dash-stat-label">Average Time</span>
            <strong className="dash-stat-value">
              {loading
                ? '—'
                : stats.averageTime !== null
                ? formatTime(stats.averageTime)
                : '--:--'}
            </strong>
          </div>
        </section>

        {/* 3. Clean Recent Games Section */}
        <section className="card dash-recent-card">
          <div className="dash-recent-header">
            <div>
              <h2>Recent Games</h2>
              <p className="dash-difficulty-line">
                Solved — Easy: <strong>{stats.completedByDifficulty.easy}</strong> ·
                Medium: <strong>{stats.completedByDifficulty.medium}</strong> ·
                Hard: <strong>{stats.completedByDifficulty.hard}</strong>
              </p>
            </div>
            <Link to="/history" className="dash-link">
              View all history →
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Loading games...</p>
            </div>
          ) : recentGames.length === 0 ? (
            <div className="empty-state">
              <p>No games played yet. Start your first puzzle above.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Difficulty</th>
                    <th>Status</th>
                    <th>Time</th>
                    <th>Hints</th>
                    <th>Played</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {recentGames.map((game) => (
                    <tr
                      key={game._id}
                      onContextMenu={(event) => handleRowContextMenu(event, game._id)}
                      title="Right-click to delete"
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
                      <td>{game.hintsUsed}/3</td>
                      <td>{new Date(game.startedAt).toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/game/${game._id}`}
                          className={`btn btn-sm ${
                            game.status === 'in-progress'
                              ? 'btn-primary'
                              : 'btn-secondary'
                          }`}
                        >
                          {game.status === 'in-progress' ? 'Resume' : 'View'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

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
