import { Link } from 'react-router-dom';
import { formatTime } from './Timer';

// Displays a single game summary card (used in Dashboard recent games)
export default function GameCard({ game, onContextMenu }) {
  const formattedDate = game.startedAt
    ? new Date(game.startedAt).toLocaleString()
    : 'Today';

  return (
    <div
      className="game-card"
      onContextMenu={(event) => onContextMenu && onContextMenu(event, game._id)}
      title="Right-click to delete this record"
    >
      <div className="game-card-info">
        <div className="game-card-meta">
          <span className={`badge badge-${game.difficulty}`}>{game.difficulty}</span>
          <span className={`badge badge-${game.status}`}>{game.status}</span>
        </div>
        <div className="game-card-meta">
          <span>Time: {formatTime(game.timeTaken)}</span>
          <span>•</span>
          <span>Hints: {game.hintsUsed}/3</span>
          <span>•</span>
          <span>{formattedDate}</span>
        </div>
      </div>

      {game.status === 'in-progress' && (
        <Link to={`/game/${game._id}`} className="btn btn-primary btn-sm">
          Resume
        </Link>
      )}
    </div>
  );
}
