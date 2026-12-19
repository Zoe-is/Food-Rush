import { useEffect, useRef, useState } from 'react';
import { RACERS } from '../game/data';
import { drawRacerPortrait } from '../game/renderer';
import type { RacerId } from '../game/types';
import { RACER_IMAGES } from './racerAssets';

interface RacerAvatarProps {
  racerId: RacerId;
  size?: number;
  className?: string;
  fit?: 'contain' | 'cover';
  fillParent?: boolean;
}

export function RacerAvatar({
  racerId,
  size = 96,
  className = '',
  fit = 'contain',
  fillParent = false,
}: RacerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [racerId]);

  useEffect(() => {
    if (!imgFailed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawRacerPortrait(ctx, racerId, 0.35, size, size);
  }, [imgFailed, racerId, size]);

  if (imgFailed) {
    return (
      <canvas
        ref={canvasRef}
        style={fillParent ? undefined : { width: size, height: size }}
        className={fillParent ? `w-full h-full ${className}` : className}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={RACER_IMAGES[racerId]}
      alt={RACERS[racerId].name}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      style={fillParent ? undefined : { width: size, height: size }}
      className={`${fillParent ? 'w-full h-full' : 'shrink-0'} ${
        fit === 'cover' ? 'object-cover' : 'object-contain'
      } select-none ${className}`}
    />
  );
}
