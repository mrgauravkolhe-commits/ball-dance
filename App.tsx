import React, { useState, useRef, useEffect, useCallback } from 'react';

// --- Physics Constants ---
const GRAVITY = 0.6;
const BOUNCE_FACTOR = 0.8;
const FRICTION = 0.995;
const BALL_SIZE = 100;
const MOVEMENT_THRESHOLD = 0.5;

// --- Helper Functions ---
const getRandom = (min: number, max: number) => Math.random() * (max - min) + min;
const COLORS = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688', '#4caf50', '#8bc34a', '#cddc39', '#ffeb3b', '#ffc107', '#ff9800'];

// --- Type Definitions ---
interface Vector { x: number; y: number; }
interface BallState {
  position: Vector;
  velocity: Vector;
  scale: Vector;
}
interface ConfettiParticle {
  id: number;
  color: string;
  style: React.CSSProperties;
}

// --- Reusable UI Components ---

const Ball = React.memo(({ position, scale }: { position: Vector, scale: Vector }) => {
  const shadowOpacity = Math.min(0.5, 1 - position.y / window.innerHeight * 0.7);
  const shadowSize = Math.max(1, 1.2 - position.y / window.innerHeight);

  return (
    <div
      className="absolute"
      style={{
        left: position.x,
        top: position.y,
        width: BALL_SIZE,
        height: BALL_SIZE,
        transform: `translate(-50%, -50%) scale(${scale.x}, ${scale.y})`,
        willChange: 'transform, top, left',
      }}
    >
      {/* Shadow */}
      <div
        className="absolute bottom-[-25px] left-1/2 w-full h-4 bg-black/50 rounded-full"
        style={{
          transform: `translateX(-50%) scaleX(${shadowSize})`,
          opacity: shadowOpacity,
          filter: 'blur(10px)',
        }}
      />
      {/* Ball */}
      <div
        className="w-full h-full rounded-full bg-[radial-gradient(circle_at_50%_40%,_#87CEEB,_#1E90FF)] shadow-[inset_10px_-10px_30px_rgba(0,0,0,0.3)]"
      >
        <div className="absolute top-[10%] left-[20%] w-1/2 h-1/2 bg-white/30 rounded-full blur-xl" />
      </div>
    </div>
  );
});

const Confetti = React.memo(({ origin }: { origin: Vector }) => {
  const [particles, setParticles] = useState<ConfettiParticle[]>([]);

  useEffect(() => {
    const newParticles = Array.from({ length: 100 }).map((_, i) => {
      const angle = Math.random() * 360;
      const velocity = getRandom(3, 10);
      const vx = Math.cos(angle * Math.PI / 180) * velocity;
      const vy = Math.sin(angle * Math.PI / 180) * velocity;

      return {
        id: i,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        style: {
          left: origin.x,
          top: origin.y,
          '--vx': `${vx}px`,
          '--vy': `${vy}px`,
          transform: `translate(-50%, -50%)`,
          animation: `confetti-fall ${getRandom(2, 4)}s cubic-bezier(0.1, 0.5, 0.5, 1) forwards`,
        } as React.CSSProperties,
      };
    });
    setParticles(newParticles);
  }, [origin]);

  return (
    <>
      {particles.map(p => (
        <div
          key={p.id}
          className="absolute w-3 h-3"
          style={{ ...p.style, background: p.color }}
        />
      ))}
    </>
  );
});

const HelloMessage = React.memo(({ isPopped }: { isPopped: boolean }) => (
  <h1
    className={`text-8xl font-bold text-white tracking-wider transition-all duration-500 ease-in-out ${isPopped ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}`}
    style={{ filter: 'drop-shadow(0 10px 15px rgb(255 255 255 / 0.2))' }}
  >
    HELLO
  </h1>
));

// --- Main Application Component ---

const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<number>();
  const lastMousePosRef = useRef<Vector>({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const popSoundRef = useRef<HTMLAudioElement | null>(null);
  const bounceSoundRef = useRef<HTMLAudioElement | null>(null);

  const [ballState, setBallState] = useState<BallState>({
    position: { x: window.innerWidth / 2, y: window.innerHeight / 3 },
    velocity: { x: 0, y: 0 },
    scale: { x: 1, y: 1 },
  });
  const [isPopped, setIsPopped] = useState(false);
  const [isSettled, setIsSettled] = useState(false);

  // --- Physics & Animation Loop ---
  const runAnimation = useCallback(() => {
    setBallState(prevState => {
      // FIX: The original destructuring was leading to direct state mutation and a cryptic error.
      // By creating new objects for position and velocity, we ensure immutability.
      let position = { ...prevState.position };
      let velocity = { ...prevState.velocity };

      if (!isDraggingRef.current) {
        // Apply Gravity
        velocity.y += GRAVITY;
        // Apply Friction
        velocity.x *= FRICTION;
        velocity.y *= FRICTION;

        // Update Position
        position.x += velocity.x;
        position.y += velocity.y;

        const bounds = containerRef.current?.getBoundingClientRect();
        if (bounds) {
          // Bottom boundary bounce
          if (position.y > bounds.height - BALL_SIZE / 2) {
            position.y = bounds.height - BALL_SIZE / 2;
            velocity.y *= -BOUNCE_FACTOR;
            if (Math.abs(velocity.y) > 2) bounceSoundRef.current?.play();
          }
          // Side boundaries bounce
          if (position.x > bounds.width - BALL_SIZE / 2) {
            position.x = bounds.width - BALL_SIZE / 2;
            velocity.x *= -BOUNCE_FACTOR;
          } else if (position.x < BALL_SIZE / 2) {
            position.x = BALL_SIZE / 2;
            velocity.x *= -BOUNCE_FACTOR;
          }
        }
      }

      // Squash and stretch effect based on vertical velocity
      const speed = Math.abs(velocity.y);
      const scaleY = Math.max(0.6, 1 - speed * 0.02);
      const scaleX = Math.min(1.4, 2 - scaleY);

      // Check if settled
      const settled = Math.abs(velocity.x) < MOVEMENT_THRESHOLD && Math.abs(velocity.y) < MOVEMENT_THRESHOLD;
      setIsSettled(settled);

      return { position, velocity, scale: { x: scaleX, y: scaleY } };
    });

    animationFrameRef.current = requestAnimationFrame(runAnimation);
  }, []);

  useEffect(() => {
    popSoundRef.current = document.getElementById('audio-pop') as HTMLAudioElement;
    bounceSoundRef.current = document.getElementById('audio-bounce') as HTMLAudioElement;
    animationFrameRef.current = requestAnimationFrame(runAnimation);
    return () => cancelAnimationFrame(animationFrameRef.current!);
  }, [runAnimation]);

  // --- Interaction Handlers ---
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const pointerPos = { x: e.clientX, y: e.clientY };
    const distance = Math.sqrt(Math.pow(pointerPos.x - ballState.position.x, 2) + Math.pow(pointerPos.y - ballState.position.y, 2));

    if (distance < BALL_SIZE / 2) {
      isDraggingRef.current = true;
      lastMousePosRef.current = pointerPos;
      setBallState(prev => ({ ...prev, velocity: { x: 0, y: 0 } }));
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } else if (isSettled && !isPopped) {
      setIsPopped(true);
      popSoundRef.current?.play();
    }
  }, [ballState.position, isPopped, isSettled]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const pointerPos = { x: e.clientX, y: e.clientY };
    const velocity = {
      x: (pointerPos.x - lastMousePosRef.current.x) * 1.5,
      y: (pointerPos.y - lastMousePosRef.current.y) * 1.5,
    };
    lastMousePosRef.current = pointerPos;
    setBallState(prev => ({ ...prev, position: pointerPos, velocity }));
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    isDraggingRef.current = false;
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
  }, []);

  const handleReset = useCallback(() => {
    setIsPopped(false);
    setBallState({
      position: { x: window.innerWidth / 2, y: window.innerHeight / 3 },
      velocity: { x: getRandom(-5, 5), y: getRandom(-5, 5) },
      scale: { x: 1, y: 1 },
    });
  }, []);

  return (
    <main
      ref={containerRef}
      className="w-full h-screen animate-background-pan flex justify-center items-center overflow-hidden relative select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {!isPopped ? (
        <Ball position={ballState.position} scale={ballState.scale} />
      ) : (
        <>
          <Confetti origin={ballState.position} />
          <HelloMessage isPopped={isPopped} />
        </>
      )}

      {isPopped && (
        <button
          onClick={handleReset}
          className="absolute bottom-10 px-8 py-4 bg-sky-500 text-white font-semibold rounded-lg shadow-lg hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-opacity-75 transition-all duration-300 transform hover:scale-105 z-10"
        >
          Reset
        </button>
      )}

      <div className="absolute top-5 text-center text-white/50 text-sm font-sans z-10 p-4 rounded-lg bg-black/20 backdrop-blur-sm">
        <p>Click and drag to throw the ball.</p>
        <p>Click the ball when it stops to see a surprise!</p>
      </div>
    </main>
  );
};

export default App;
