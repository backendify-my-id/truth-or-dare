import React, { useState, useEffect } from 'react';
import { playTick } from '../utils/audio';

const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians)
  };
};

const getArcPath = (x, y, radius, startAngle, endAngle) => {
  const start = polarToCartesian(x, y, radius, endAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M", x, y,
    "L", start.x, start.y,
    "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
    "Z"
  ].join(" ");
};

const segments = [
  { type: 'TRUTH', color: 'url(#truth-grad)', label: 'TRUTH' },
  { type: 'DARE', color: 'url(#dare-grad)', label: 'DARE' },
  { type: 'DOUBLE_POINTS', color: 'url(#double-grad)', label: 'DOUBLE' },
  { type: 'TRUTH', color: 'url(#truth-grad)', label: 'TRUTH' },
  { type: 'STEAL_POINTS', color: 'url(#steal-grad)', label: 'STEAL' },
  { type: 'DARE', color: 'url(#dare-grad)', label: 'DARE' },
  { type: 'SKIP_TURN', color: 'url(#skip-grad)', label: 'SKIP' },
  { type: 'SWAP_TURN', color: 'url(#swap-grad)', label: 'SWAP' },
];

const dots = Array.from({ length: 24 }).map((_, idx) => {
  const angle = (idx * 360) / 24;
  return polarToCartesian(100, 100, 93, angle);
});

export default function SpinningWheel({ isSpinning, spinTargetType }) {
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (isSpinning) {
      // Play tick-tick sound effect
      let delay = 50;
      let active = true;
      const playTicks = () => {
        if (!active) return;
        playTick();
        delay = Math.min(1000, delay * 1.14);
        if (delay < 800) {
          setTimeout(playTicks, delay);
        }
      };
      playTicks();

      // Find target segment index based on target type
      let candidates = [];
      if (spinTargetType) {
        candidates = segments
          .map((seg, idx) => (seg.type === spinTargetType ? idx : -1))
          .filter(idx => idx !== -1);
      }
      
      if (candidates.length === 0) {
        candidates = [0, 1, 2, 3, 4, 5, 6, 7];
      }
      
      const targetIdx = candidates[Math.floor(Math.random() * candidates.length)];
      
      setRotation(prev => {
        // Calculate next spin rotation angle (accumulating to spin clockwise)
        const baseCycles = Math.ceil(prev / 360) + 6; // Spin at least 6 full cycles
        const nextRotation = baseCycles * 360 + (360 - (targetIdx * 45 + 22.5));
        return nextRotation;
      });

      return () => {
        active = false;
      };
    }
  }, [isSpinning, spinTargetType]);

  return (
    <div className="flex flex-col items-center justify-center p-2 animate-zoom-in">
      <div className="relative w-64 h-64 md:w-72 md:h-72 select-none">
        {/* Outer Glowing Ring */}
        <div className="absolute inset-0 rounded-full border border-purple-500/20 bg-purple-500/5 dark:bg-purple-950/10 shadow-2xl animate-pulse-glow" />
        
        {/* Wheel SVG */}
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full drop-shadow-2xl"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: isSpinning 
              ? 'transform 3s cubic-bezier(0.1, 0.8, 0.15, 1)' 
              : 'transform 0.5s ease-out',
          }}
        >
          <defs>
            <linearGradient id="truth-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="50%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#1d4ed8" />
            </linearGradient>
            <linearGradient id="dare-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#db2777" />
              <stop offset="50%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#be185d" />
            </linearGradient>
            <linearGradient id="double-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="steal-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
            <linearGradient id="skip-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="swap-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="50%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {/* Main Wheel Circle */}
          <circle cx="100" cy="100" r="95" fill="#1e293b" stroke="#334155" strokeWidth="2" />

          {/* Wheel Segments */}
          {segments.map((seg, i) => {
            const startAngle = i * 45;
            const endAngle = (i + 1) * 45;
            const pathData = getArcPath(100, 100, 90, startAngle, endAngle);

            const labelAngle = startAngle + 22.5;
            const labelPos = polarToCartesian(100, 100, 60, labelAngle);

            return (
              <g key={i}>
                <path
                  d={pathData}
                  fill={seg.color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  strokeOpacity="0.25"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  fill="#ffffff"
                  fontSize="8"
                  fontWeight="900"
                  letterSpacing="1"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${labelAngle} ${labelPos.x} ${labelPos.y})`}
                >
                  {seg.label}
                </text>
              </g>
            );
          })}

          {/* Decorative Inner Ring */}
          <circle cx="100" cy="100" r="90" fill="none" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.1" />

          {/* Flashing bulbs around outer rim */}
          {dots.map((dot, idx) => (
            <circle
              key={idx}
              cx={dot.x}
              cy={dot.y}
              r="1.8"
              className={
                isSpinning 
                  ? (idx % 2 === 0 ? 'animate-flash-even' : 'animate-flash-odd')
                  : ''
              }
              fill="#ffffff"
              opacity="0.9"
            />
          ))}

          {/* Outer Wheel Shadow Edge */}
          <circle cx="100" cy="100" r="94" fill="none" stroke="#0f172a" strokeWidth="1" opacity="0.3" />
        </svg>

        {/* Fixed Top Pointer (Doesn't spin) */}
        <div className="absolute top-[-8px] left-[50%] translate-x-[-50%] w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-purple-600 dark:border-t-purple-400 drop-shadow-[0_4px_8px_rgba(168,85,247,0.5)] z-20">
          <div className="absolute top-[-21px] left-[-3px] w-1.5 h-1.5 bg-white rounded-full animate-ping" />
        </div>

        {/* Fixed Center Cap (Doesn't spin) */}
        <div 
          className="absolute top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-10 h-10 rounded-full bg-white dark:bg-slate-900 border-4 border-purple-500 shadow-xl flex items-center justify-center z-10"
          style={{
            boxShadow: '0 0 15px rgba(168, 85, 247, 0.4)',
          }}
        >
          <div className="w-3 h-3 rounded-full bg-gradient-to-tr from-purple-600 to-pink-500 animate-pulse" />
        </div>
      </div>
      
      {/* Spinning Indicator Text */}
      <p className="mt-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest h-5">
        {isSpinning ? '🎲 Choosing a challenge...' : 'Wheel is ready'}
      </p>
    </div>
  );
}
