import { useEffect, useRef } from 'react';
import { drawRacerPortrait } from '../game/renderer';
import type { RacerId } from '../game/types';

interface RacerAvatarProps {
  racerId: RacerId;
  size?: number;
  className?: string;
}

export function RacerAvatar({ racerId, size = 84, className = '' }: RacerAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRacerPortrait(ctx, racerId, 0.35, size, size);
  }, [racerId, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={className}
      aria-hidden="true"
    />
  );
}
