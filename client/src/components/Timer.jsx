// Helper function to format total seconds into MM:SS
export function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function Timer({ seconds, isPaused }) {
  return (
    <div className="timer-box" aria-label="Elapsed game time">
      <span>{isPaused ? '⏸' : '⏱'}</span>
      <span>{formatTime(seconds)}</span>
    </div>
  );
}
