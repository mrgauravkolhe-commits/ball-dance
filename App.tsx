
import React, { useState, useCallback } from 'react';

// Enum for managing the application's state
enum AnimationState {
  Idle,
  Bouncing,
  Popped,
}

// --- Reusable UI Components (defined outside the main App to avoid re-creation on render) ---

interface BallProps {
  isBouncing: boolean;
  isPopped: boolean;
  onAnimationEnd: () => void;
}

const Ball: React.FC<BallProps> = ({ isBouncing, isPopped, onAnimationEnd }) => {
  const ballClasses = `
    relative w-48 h-48 rounded-full
    bg-[radial-gradient(circle_at_50%_40%,_#87CEEB,_#1E90FF)]
    shadow-[inset_10px_-10px_30px_rgba(0,0,0,0.3)]
    transition-all duration-500 ease-out
    ${isBouncing ? 'animate-bounce-and-pop' : ''}
    ${isPopped ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}
  `;

  // Inner highlight to enhance the 3D effect
  const highlightClasses = `
    absolute top-[10%] left-[20%] w-1/2 h-1/2
    bg-white/30 rounded-full
    blur-xl
  `;

  return (
    <div className="relative" style={{ filter: 'drop-shadow(0 25px 25px rgb(0 0 0 / 0.5))' }}>
      <div
        className={ballClasses}
        onAnimationEnd={onAnimationEnd}
      >
        <div className={highlightClasses}></div>
      </div>
    </div>
  );
};


interface HelloMessageProps {
  isPopped: boolean;
}

const HelloMessage: React.FC<HelloMessageProps> = ({ isPopped }) => {
  const messageClasses = `
    text-7xl font-bold text-white tracking-wider
    transition-all duration-500 ease-in-out delay-200
    ${isPopped ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}
  `;
  
  return (
    <div className="relative" style={{ filter: 'drop-shadow(0 10px 15px rgb(255 255 255 / 0.2))' }}>
       <h1 className={messageClasses}>
        HELLO
      </h1>
    </div>
  );
};


interface ControlButtonProps {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

const ControlButton: React.FC<ControlButtonProps> = ({ onClick, disabled = false, children }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="absolute bottom-20 px-8 py-4 bg-sky-500 text-white font-semibold rounded-lg shadow-lg hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-opacity-75 transition-all duration-300 transform hover:scale-105 disabled:bg-gray-500 disabled:cursor-not-allowed disabled:scale-100"
    >
      {children}
    </button>
  );
};

// --- Main Application Component ---

const App: React.FC = () => {
  const [animationState, setAnimationState] = useState<AnimationState>(AnimationState.Idle);

  const handleBounceClick = useCallback(() => {
    if (animationState === AnimationState.Idle) {
      setAnimationState(AnimationState.Bouncing);
    }
  }, [animationState]);

  const handleAnimationEnd = useCallback(() => {
    if (animationState === AnimationState.Bouncing) {
      setAnimationState(AnimationState.Popped);
    }
  }, [animationState]);

  const handleResetClick = useCallback(() => {
    setAnimationState(AnimationState.Idle);
  }, []);
  
  return (
    <main className="w-full h-screen bg-gradient-to-br from-gray-800 via-gray-900 to-black flex flex-col justify-center items-center overflow-hidden relative">
      <div className="flex-grow flex items-center justify-center">
        <div className="w-48 h-48 flex items-center justify-center">
            {animationState !== AnimationState.Popped && (
                <Ball
                    isBouncing={animationState === AnimationState.Bouncing}
                    isPopped={animationState === AnimationState.Popped}
                    onAnimationEnd={handleAnimationEnd}
                />
            )}
            {animationState === AnimationState.Popped && (
                <HelloMessage isPopped={animationState === AnimationState.Popped} />
            )}
        </div>
      </div>

      {animationState === AnimationState.Idle && (
        <ControlButton onClick={handleBounceClick}>
          Bounce It!
        </ControlButton>
      )}
      
      {animationState === AnimationState.Popped && (
        <ControlButton onClick={handleResetClick}>
          Reset
        </ControlButton>
      )}
    </main>
  );
};

export default App;
