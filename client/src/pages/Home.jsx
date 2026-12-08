import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Decorative sample grid shown in the Landing Page hero preview
const PREVIEW_GRID = [
  5, 3, 0, 0, 7, 0, 0, 0, 0,
  6, 0, 0, 1, 9, 5, 0, 0, 0,
  0, 9, 8, 0, 0, 0, 0, 6, 0,
  8, 0, 0, 0, 6, 0, 0, 0, 3,
  4, 0, 0, 8, 0, 3, 0, 0, 1,
  7, 0, 0, 0, 2, 0, 0, 0, 6,
  0, 6, 0, 0, 0, 0, 2, 8, 0,
  0, 0, 0, 4, 1, 9, 0, 0, 5,
  0, 0, 0, 0, 8, 0, 0, 7, 9,
];

const FEATURES = [
  {
    icon: '9×9',
    title: 'Three Difficulty Levels',
    description:
      'Choose from Easy, Medium, and Hard puzzles designed to match both beginners and experienced solvers.',
  },
  {
    icon: '💡',
    title: 'Smart Hint System',
    description:
      'Stuck on a tricky cell? Use up to 3 server-verified hints per game without spoiling the whole board.',
  },
  {
    icon: '⏱',
    title: 'Timer & Auto-Save',
    description:
      'Track your solving speed with pause/resume support and pick up unfinished games right where you left off.',
  },
  {
    icon: '✓',
    title: 'Instant Answer Checking',
    description:
      'Validate individual entries or submit your completed board with private server-side verification.',
  },
  {
    icon: '📊',
    title: 'Personal Statistics',
    description:
      'Review your total games, completion rate, best time, average time, and progress across difficulties.',
  },
  {
    icon: '📱',
    title: 'Play Anywhere',
    description:
      'Responsive design with both keyboard controls and an on-screen number pad for desktop, tablet, and mobile.',
  },
];

export default function Home() {
  const { user } = useAuth();

  return (
    <div>
      {/* Hero Section */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-badge">Daily Puzzle Challenge</span>
            <h1>Sharpen Your Mind with Classic 9×9 Sudoku</h1>
            <p>
              Sudoku is a logic-based number puzzle where every row, column, and
              3×3 box must contain the digits 1 through 9 without repeating.
              Challenge yourself daily, save your progress, and beat your best
              completion time.
            </p>

            <div className="hero-actions">
              <Link to="/game" className="btn btn-primary btn-lg">
                Play Now
              </Link>
              {!user && (
                <>
                  <Link to="/login" className="btn btn-outline-light btn-lg">
                    Login
                  </Link>
                  <Link to="/register" className="btn btn-secondary btn-lg">
                    Register
                  </Link>
                </>
              )}
              {user && (
                <Link to="/dashboard" className="btn btn-outline-light btn-lg">
                  Go to Dashboard
                </Link>
              )}
            </div>
          </div>

          <div className="hero-preview-card" aria-hidden="true">
            <div className="mini-board">
              {PREVIEW_GRID.map((val, index) => {
                const row = Math.floor(index / 9);
                const hasRowBorder = row === 2 || row === 5;
                return (
                  <div
                    key={index}
                    className={`mini-cell ${val !== 0 ? 'filled' : ''} ${
                      hasRowBorder ? 'row-border' : ''
                    }`}
                  >
                    {val !== 0 ? val : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <h2>Everything You Need for a Great Sudoku Session</h2>
            <p>
              Clean gameplay, distraction-free controls, and persistent progress
              tracking built for everyday puzzle fans.
            </p>
          </div>

          <div className="features-grid">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="feature-card">
                <div className="feature-icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-inner">
          <span>Sudoku – Daily Puzzle Challenge</span>
          <span>Built with React, Express, and MongoDB</span>
        </div>
      </footer>
    </div>
  );
}
