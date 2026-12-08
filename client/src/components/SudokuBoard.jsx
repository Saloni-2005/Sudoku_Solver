// Interactive 9x9 Sudoku Board component
// Highlights the selected cell, its row/column/3x3 box, and any cells with the same number.
export default function SudokuBoard({
  initialBoard,
  board,
  selectedCell,
  onSelectCell,
  conflictCells = [],
  hintedCells = [],
  isPaused,
  onResume,
  showPlayOverlay = false,
  playOverlayText = 'Click Play to start the timer and begin solving.',
  onPlay,
  playBusy = false,
}) {
  // Determine the number currently in the selected cell (if any) for same-number highlighting
  const selectedValue =
    selectedCell && board[selectedCell.row][selectedCell.col] !== 0
      ? board[selectedCell.row][selectedCell.col]
      : null;

  // Helper to check if two cells are in the same 3x3 box
  function isSameBox(rowA, colA, rowB, colB) {
    return (
      Math.floor(rowA / 3) === Math.floor(rowB / 3) &&
      Math.floor(colA / 3) === Math.floor(colB / 3)
    );
  }

  return (
    <div className="board-wrapper">
      <div className="sudoku-board" role="grid" aria-label="Sudoku 9 by 9 board">
        {board.map((rowValues, rowIndex) =>
          rowValues.map((cellValue, colIndex) => {
            const cellKey = `${rowIndex}-${colIndex}`;
            const isFixed = initialBoard[rowIndex][colIndex] !== 0;
            const isSelected =
              selectedCell &&
              selectedCell.row === rowIndex &&
              selectedCell.col === colIndex;

            // Highlight cells sharing the same row, column, or 3x3 box as the selected cell
            const isRelated =
              selectedCell &&
              !isSelected &&
              (selectedCell.row === rowIndex ||
                selectedCell.col === colIndex ||
                isSameBox(selectedCell.row, selectedCell.col, rowIndex, colIndex));

            const isSameNumber =
              selectedValue !== null && !isSelected && cellValue === selectedValue;

            const isConflict = conflictCells.includes(cellKey);
            const isHinted = hintedCells.includes(cellKey);

            // Build CSS classes cleanly so each state is easy to understand
            const classNames = ['sudoku-cell'];
            if (isFixed) classNames.push('fixed');
            if (isRelated) classNames.push('related');
            if (isSameNumber) classNames.push('same-number');
            if (isSelected) classNames.push('selected');
            if (isConflict) classNames.push('conflict');
            if (isHinted && !isFixed) classNames.push('hinted');

            // Thick borders separate the 3x3 boxes
            if (colIndex === 2 || colIndex === 5) {
              classNames.push('border-right-thick');
            }
            if (rowIndex === 2 || rowIndex === 5) {
              classNames.push('border-bottom-thick');
            }

            return (
              <button
                key={cellKey}
                type="button"
                className={classNames.join(' ')}
                onClick={() => onSelectCell(rowIndex, colIndex)}
                aria-label={`Row ${rowIndex + 1} Column ${colIndex + 1}, ${
                  cellValue === 0 ? 'empty' : cellValue
                }`}
              >
                {cellValue === 0 ? '' : cellValue}
              </button>
            );
          })
        )}
      </div>

      {showPlayOverlay && (
        <div className="pause-overlay">
          <h2>Ready to Play?</h2>
          <p>{playOverlayText}</p>
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={onPlay}
            disabled={playBusy}
          >
            {playBusy ? 'Starting...' : '▶ Play'}
          </button>
        </div>
      )}

      {!showPlayOverlay && isPaused && (
        <div className="pause-overlay">
          <h2>Game Paused</h2>
          <p>The timer is stopped. Resume whenever you are ready.</p>
          <button type="button" className="btn btn-primary" onClick={onResume}>
            Resume Game
          </button>
        </div>
      )}
    </div>
  );
}
