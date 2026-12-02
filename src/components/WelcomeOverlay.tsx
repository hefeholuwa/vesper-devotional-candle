import React from 'react';
import { Flame } from 'lucide-react';

interface WelcomeOverlayProps {
  onEnter: () => void;
}

export const WelcomeOverlay: React.FC<WelcomeOverlayProps> = ({ onEnter }) => {
  return (
    <div className="welcome-overlay" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-card">
        <div className="welcome-emblem" aria-hidden="true">
          <Flame size={26} />
        </div>
        <h1 id="welcome-title" className="welcome-title">
          Vesper
        </h1>
        <p className="welcome-copy">
          A quiet room for prayer, meditation, and stillness. Choose a traditional candle, light it, and rest in its steady flame.
        </p>
        <button type="button" className="light-btn" onClick={onEnter}>
          Enter Sanctuary
        </button>
      </div>
    </div>
  );
};
