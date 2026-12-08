// On-screen Number Pad (1-9) plus Erase and Hint actions
export default function NumberPad({
  onNumberClick,
  onErase,
  onHint,
  hintsLeft,
  disabled,
  completedNumbers = [],
}) {
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  return (
    <div className="number-pad-card">
      <div className="number-pad-title">Number Pad</div>

      <div className="number-pad-grid">
        {numbers.map((num) => {
          const isNumberDone = completedNumbers.includes(num);
          return (
            <button
              key={num}
              type="button"
              className={`num-btn ${isNumberDone ? 'num-btn-done' : ''}`}
              onClick={() => onNumberClick(num)}
              disabled={disabled || isNumberDone}
              title={isNumberDone ? `${num} is completed on all rows and columns` : `Place ${num}`}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div className="pad-tools">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onErase}
          disabled={disabled}
        >
          Erase
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onHint}
          disabled={disabled || hintsLeft <= 0}
        >
          Hint ({hintsLeft})
        </button>
      </div>
    </div>
  );
}
