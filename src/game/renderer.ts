import { RACERS, TRACKS } from './data';
import { calculateRoadCenterX } from './rules';
import type {
  BoostPad,
  FloatingCallout,
  Particle,
  RacerEntity,
  RacerId,
  TrackCoin,
  TrackDecoration,
  TrackId,
  TrackObstacle,
  WeatherKind,
} from './types';

export interface RenderState {
  trackId: TrackId;
  weather: WeatherKind;
  trackLength: number;
  cameraDistance: number;
  cameraX: number;
  cameraZoom?: number;
  shakeX: number;
  shakeY: number;
  time: number;
  racers: RacerEntity[];
  obstacles: TrackObstacle[];
  coins: TrackCoin[];
  boostPads: BoostPad[];
  decorations: TrackDecoration[];
  particles: Particle[];
  callouts: FloatingCallout[];
  playerBoosting: boolean;
  playerSpeedRatio: number;
  isTeamMode: boolean;
  isMultiplayer: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawFoodCharacter(
  ctx: CanvasRenderingContext2D,
  id: RacerId,
  opts: {
    x: number;
    y: number;
    scale?: number;
    leanAngle?: number;
    squashX?: number;
    squashY?: number;
    animPhase?: number;
    boosting?: boolean;
    hitFlash?: number;
    blink?: boolean;
    showNameTag?: boolean;
    isPlayer?: boolean;
    isRemote?: boolean;
    displayName?: string;
    playerIndex?: 0 | 1 | null;
    team?: 'red' | 'blue' | null;
    time?: number;
  }
): void {
  const {
    x,
    y,
    scale = 1,
    leanAngle = 0,
    squashX = 1,
    squashY = 1,
    animPhase = 0,
    boosting = false,
    hitFlash = 0,
    blink = false,
    showNameTag = false,
    isPlayer = false,
    isRemote = false,
    displayName = '',
    playerIndex = null,
    team = null,
    time = 0,
  } = opts;

  ctx.save();
  ctx.translate(x, y);

  // Drop shadow on road
  ctx.save();
  ctx.fillStyle = 'rgba(15, 10, 30, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 22 * scale, 26 * scale * squashX, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Team or Player ring marker under racer
  if (team || isPlayer || isRemote) {
    ctx.save();
    let ringColor = '#38BDF8';
    if (team === 'red') {
      ringColor = isPlayer ? '#FCA5A5' : '#EF4444';
    } else if (team === 'blue') {
      ringColor = isPlayer ? '#93C5FD' : '#3B82F6';
    } else if (isRemote) {
      ringColor = boosting ? '#FDE047' : '#A855F7';
    } else if (playerIndex === 1) {
      ringColor = boosting ? '#FDE047' : '#F472B6';
    } else if (boosting) {
      ringColor = '#FDE047';
    }
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = (isPlayer ? 3.5 : 2.5) * scale;
    ctx.beginPath();
    ctx.ellipse(0, 22 * scale, 31 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.rotate(leanAngle);
  ctx.scale(scale * squashX, scale * squashY);

  // Exhaust flames when boosting
  if (boosting) {
    const flameLen = 22 + Math.sin(time * 42) * 8;
    const def = RACERS[id];
    ctx.save();
    ctx.fillStyle = def.flameColor;
    ctx.beginPath();
    ctx.moveTo(-12, 18);
    ctx.lineTo(-4, 18 + flameLen);
    ctx.lineTo(0, 22 + flameLen * 0.7);
    ctx.lineTo(6, 18 + flameLen);
    ctx.lineTo(13, 18);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-6, 18);
    ctx.lineTo(0, 18 + flameLen * 0.55);
    ctx.lineTo(6, 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Animated racing sneakers
  const leftKick = Math.sin(animPhase) * 4.5;
  const rightKick = Math.sin(animPhase + Math.PI) * 4.5;

  const drawFoot = (fx: number, fy: number) => {
    ctx.fillStyle = team === 'red' ? '#991B1B' : team === 'blue' ? '#1E3A8A' : '#1E1B4B';
    drawRoundedRect(ctx, fx - 7, fy - 4, 14, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, fx - 5, fy + 2, 10, 4, 2);
    ctx.fill();
  };
  drawFoot(-14, 18 + leftKick);
  drawFoot(14, 18 + rightKick);

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (id === 'burger') {
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -23, 6, 46, 13, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#78350F';
    drawRoundedRect(ctx, -25, -2, 50, 11, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-22, -2);
    ctx.lineTo(-10, 8);
    ctx.lineTo(0, -1);
    ctx.lineTo(11, 9);
    ctx.lineTo(22, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.moveTo(-25, -4);
    for (let i = -20; i <= 20; i += 8) {
      ctx.quadraticCurveTo(i, i % 16 === 0 ? -9 : -1, i + 4, -4);
    }
    ctx.lineTo(25, -4);
    ctx.lineTo(25, -7);
    ctx.lineTo(-25, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-24, -6);
    ctx.bezierCurveTo(-24, -29, 24, -29, 24, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-7, -18, 9, 3.5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    for (const [sx, sy, rot] of [
      [-11, -18, 0.3],
      [0, -21, -0.1],
      [11, -17, -0.4],
      [-5, -13, 0.2],
      [8, -12, -0.2],
    ]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.4, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = team === 'blue' ? '#3B82F6' : '#EF4444';
    ctx.fillRect(-23, -12, 46, 5);
    ctx.strokeRect(-23, -12, 46, 5);

    drawCartoonEyes(ctx, 0, -5, blink);
  } else if (id === 'pizza') {
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 3;

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.lineTo(25, 16);
    ctx.lineTo(-25, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D97706';
    drawRoundedRect(ctx, -27, 11, 54, 10, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#DC2626';
    for (const [px, py, pr] of [
      [-9, 4, 5],
      [10, 5, 5],
      [0, -13, 4.2],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#18181B';
    drawRoundedRect(ctx, -14, -7, 12, 7, 2);
    ctx.fill();
    drawRoundedRect(ctx, 2, -7, 12, 7, 2);
    ctx.fill();
    ctx.fillRect(-2, -5, 4, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-11, -6, 4, 1.5);
    ctx.fillRect(5, -6, 4, 1.5);
  } else if (id === 'hotdog') {
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 3;

    ctx.fillStyle = '#FBBF24';
    drawRoundedRect(ctx, -21, -24, 42, 46, 19);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EA580C';
    drawRoundedRect(ctx, -12, -28, 24, 52, 12);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.bezierCurveTo(6, 8, -7, 2, 5, -4);
    ctx.stroke();

    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(4, 15);
    ctx.bezierCurveTo(-5, 9, 6, 3, -3, -3);
    ctx.stroke();

    drawCartoonEyes(ctx, 0, -12, blink);
  } else if (id === 'donut') {
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 3;

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(0, -2, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(0, -3, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4C1D95';
    ctx.beginPath();
    ctx.arc(0, -1, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sprinkles: Array<[number, number, string, number]> = [
      [-13, -12, '#FDE047', 0.4],
      [13, -11, '#38BDF8', -0.5],
      [-15, 5, '#4ADE80', -0.3],
      [14, 6, '#FFFFFF', 0.6],
      [0, -17, '#38BDF8', 0.1],
    ];
    for (const [sx, sy, scol, rot] of sprinkles) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.fillStyle = scol;
      drawRoundedRect(ctx, -3, -1.5, 6, 3, 1.5);
      ctx.fill();
      ctx.restore();
    }

    drawCartoonEyes(ctx, 0, -10, blink);
  } else if (id === 'fries') {
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 3;

    const fryOffsets = [-15, -9, -3, 3, 9, 15];
    fryOffsets.forEach((fx, idx) => {
      const h = 18 + (idx % 2 === 0 ? 7 : 2);
      ctx.fillStyle = idx % 2 === 0 ? '#FACC15' : '#FDE047';
      drawRoundedRect(ctx, fx - 3.5, -12 - h * 0.6, 7, h, 2.5);
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-21, -8);
    ctx.lineTo(21, -8);
    ctx.lineTo(17, 19);
    ctx.lineTo(-17, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 9, 6, 0, Math.PI, false);
    ctx.fill();

    drawCartoonEyes(ctx, 0, 1, blink);
  }

  if (hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, hitFlash * 3)})`;
    ctx.beginPath();
    ctx.arc(0, -2, 27, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Name / Team / Player badge above racer
  if (showNameTag && (isPlayer || isRemote || team !== null)) {
    ctx.save();
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    let label = '';
    let borderCol = '#38BDF8';
    let bgCol = '#0F172A';

    if (team === 'red') {
      label = displayName && (isPlayer || isRemote)
        ? isPlayer ? `YOU · ${displayName}` : displayName
        : isPlayer ? 'YOU · RED' : 'RED';
      borderCol = '#EF4444';
      bgCol = isPlayer ? '#7F1D1D' : '#450A0A';
    } else if (team === 'blue') {
      label = displayName && (isPlayer || isRemote)
        ? isPlayer ? `YOU · ${displayName}` : displayName
        : isPlayer ? 'YOU · BLUE' : 'BLUE';
      borderCol = '#3B82F6';
      bgCol = isPlayer ? '#1E3A8A' : '#172554';
    } else if (isRemote) {
      label = displayName || 'RIVAL';
      borderCol = '#A855F7';
      bgCol = '#2E1065';
    } else if (playerIndex === 0) {
      label = displayName && displayName !== RACERS[id].name ? `YOU · ${displayName}` : 'YOU';
      borderCol = '#38BDF8';
    } else if (playerIndex === 1) {
      label = 'P2';
      borderCol = '#F472B6';
    }

    if (label) {
      const w = Math.max(40, label.length * 7 + 16);
      const pillH = 18;
      const pillY = y - 48 * scale - 6;
      ctx.fillStyle = bgCol;
      drawRoundedRect(ctx, x - w / 2, pillY, w, pillH, 6);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, pillY + pillH / 2 + 0.5);
    }
    ctx.restore();
  }
}

function drawCartoonEyes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  blink: boolean
): void {
  for (const offset of [-7.5, 7.5]) {
    const ex = cx + offset;
    if (blink) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 4, cy);
      ctx.lineTo(ex + 4, cy);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ex, cy, 4.6, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex, cy - 0.8, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.9, cy - 1.8, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawRacerPortrait(
  ctx: CanvasRenderingContext2D,
  id: RacerId,
  time: number,
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);
  const bob = Math.sin(time * 4) * 2.5;
  const lean = Math.sin(time * 2.2) * 0.06;
  drawFoodCharacter(ctx, id, {
    x: width / 2,
    y: height / 2 - 1 + bob,
    scale: Math.min(width, height) / 84,
    leanAngle: lean,
    animPhase: time * 9,
    boosting: false,
    blink: Math.sin(time * 1.7) > 0.96,
    time,
  });
}

function drawTrackProp(
  ctx: CanvasRenderingContext2D,
  trackId: TrackId,
  x: number,
  y: number,
  variant: number,
  scale: number,
  seed: number,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sway = Math.sin(time * 2 + seed) * 0.045;
  ctx.rotate(sway);

  if (trackId === 'candy') {
    if (variant % 3 === 0) {
      // Giant Swirl Lollipop
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-3, 0, 6, 36);
      ctx.fillStyle = seed % 2 === 0 ? '#EC4899' : '#38BDF8';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -10, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -10, 13, 0, Math.PI * 1.45);
      ctx.stroke();
    } else if (variant % 3 === 1) {
      // Chocolate Cupcake Tower
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.lineTo(16, 2);
      ctx.lineTo(12, 22);
      ctx.lineTo(-12, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(0, -4, 18, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -23, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Candy Cane Mint Tree
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -6, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDF2F8';
      ctx.beginPath();
      ctx.arc(-5, -10, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trackId === 'city') {
    if (variant % 2 === 0) {
      // Burger Diner Tower
      ctx.fillStyle = '#312E81';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, -24, -24, 48, 48, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-14, -12, 28, 8);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-14, 2, 18, 6);
    } else {
      // Giant Soda Cup Tower
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.lineTo(16, -12);
      ctx.lineTo(12, 22);
      ctx.lineTo(-12, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-17, -17, 34, 6);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -17);
      ctx.lineTo(8, -32);
      ctx.lineTo(15, -32);
      ctx.stroke();
    }
  } else if (trackId === 'dessert') {
    if (variant % 2 === 0) {
      // Giant Birthday Layer Cake
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, -22, -4, 44, 22, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFBEB';
      drawRoundedRect(ctx, -16, -18, 32, 16, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-2, -28, 4, 10);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(0, -30, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Ice Cream Sundae Cone
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(16, 4);
      ctx.lineTo(0, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = seed % 2 === 0 ? '#F472B6' : '#A7F3D0';
      ctx.beginPath();
      ctx.arc(0, -4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -23, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trackId === 'kitchen') {
    if (variant % 3 === 0) {
      // Frying Pan
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.fillRect(-4, 12, 8, 24);
      ctx.strokeRect(-4, 12, 8, 24);
      ctx.beginPath();
      ctx.arc(0, -6, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, -6, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant % 3 === 1) {
      // Butter Block
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#854D0E';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, -18, -14, 36, 28, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      // Sizzling Soup Pot
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, -18, -12, 36, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.ellipse(0, -10, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trackId === 'icecream') {
    if (variant % 2 === 0) {
      // Giant Popsicle Palm
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-3.5, 4, 7, 26);
      ctx.fillStyle = seed % 2 === 0 ? '#38BDF8' : '#F472B6';
      ctx.strokeStyle = '#0C4A6E';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, -15, -24, 30, 32, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-7, -18, 4, 16);
    } else {
      // Snowman Ice Cream Scoop
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 6, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(0, -12, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, -10);
      ctx.lineTo(0, -8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (trackId === 'volcano') {
    if (variant % 2 === 0) {
      // Erupting Mini Pizza Volcano
      ctx.fillStyle = '#450A0A';
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, 20);
      ctx.lineTo(-10, -14);
      ctx.lineTo(10, -14);
      ctx.lineTo(24, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing lava crater
      const pulse = 0.8 + Math.sin(time * 6 + seed) * 0.2;
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.ellipse(0, -14, 10 * pulse, 5 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Brick Pizza Oven Dome
      ctx.fillStyle = '#B91C1C';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 6, 20, Math.PI, 0);
      ctx.lineTo(20, 20);
      ctx.lineTo(-20, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 14, 9, Math.PI, 0);
      ctx.fill();
    }
  } else if (trackId === 'chocolate') {
    if (variant % 2 === 0) {
      // Frosted Cocoa Pine Tree
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-4, 10, 8, 16);
      ctx.fillStyle = '#78350F';
      ctx.strokeStyle = '#271206';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(20, 12);
      ctx.lineTo(-20, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Whipped cream cap
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(9, -10);
      ctx.lineTo(-9, -10);
      ctx.closePath();
      ctx.fill();
    } else {
      // Giant Golden-Foil Chocolate Bar
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, -16, -22, 32, 42, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      drawRoundedRect(ctx, -13, -18, 26, 22, 2);
      ctx.fill();
    }
  } else {
    // Neon Food City
    const neonCol = seed % 2 === 0 ? '#22D3EE' : '#E879F9';
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = neonCol;
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, -22, -24, 44, 48, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing holographic food icon bars
    ctx.fillStyle = neonCol;
    ctx.fillRect(-13, -14, 26, 7);
    ctx.fillStyle = seed % 2 === 0 ? '#FACC15' : '#22D3EE';
    ctx.fillRect(-13, -2, 18, 6);
    ctx.fillStyle = '#E879F9';
    ctx.fillRect(-13, 9, 24, 5);
  }

  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: TrackObstacle,
  x: number,
  y: number,
  trackId: TrackId,
  time: number
): void {
  ctx.save();
  ctx.translate(x, y);

  if (obs.kind === 'puddle') {
    const colorMap: Record<TrackId, [string, string]> = {
      candy: ['#F472B6', '#9D174D'],
      city: ['#DC2626', '#7F1D1D'],
      dessert: ['#D97706', '#78350F'],
      kitchen: ['#EAB308', '#854D0E'],
      icecream: ['#E0F2FE', '#0284C7'],
      volcano: ['#FB923C', '#9A3412'],
      chocolate: ['#451A03', '#271206'],
      neon: ['#22D3EE', '#E879F9'],
    };
    const [color, rim] = colorMap[trackId];

    ctx.fillStyle = color;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, obs.radius * 1.15, obs.radius * 0.78, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(
      -obs.radius * 0.35,
      -obs.radius * 0.2,
      obs.radius * 0.35,
      obs.radius * 0.16,
      -0.3,
      0,
      Math.PI * 2
    );
    ctx.fill();
  } else if (obs.kind === 'moving') {
    ctx.save();
    ctx.strokeStyle = trackId === 'neon' ? 'rgba(34,211,238,0.4)' : 'rgba(255, 255, 255, 0.25)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(36, 0);
    ctx.stroke();
    ctx.restore();

    const spin = time * 5 * (obs.moveSpeed >= 0 ? 1 : -1);
    ctx.rotate(spin);

    if (trackId === 'kitchen') {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -obs.radius, -10, obs.radius * 2, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-obs.radius - 7, -5, 7, 10);
      ctx.fillRect(obs.radius, -5, 7, 10);
    } else if (trackId === 'volcano') {
      // Rolling giant pepperoni slice wheel
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FCA5A5';
      for (const [fx, fy] of [
        [-6, -6],
        [7, -4],
        [-3, 8],
        [6, 7],
      ]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (trackId === 'icecream') {
      // Rolling snowball
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.arc(-6, -5, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (trackId === 'neon') {
      // Cyber Pizza Drone
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-obs.radius + 4, 0);
      ctx.lineTo(obs.radius - 4, 0);
      ctx.moveTo(0, -obs.radius + 4);
      ctx.lineTo(0, obs.radius - 4);
      ctx.stroke();
    } else {
      // Rolling giant peppermint / truffle
      ctx.fillStyle = trackId === 'chocolate' ? '#78350F' : '#FFFFFF';
      ctx.strokeStyle = trackId === 'chocolate' ? '#451A03' : '#9F1239';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trackId === 'chocolate' ? '#FDE68A' : '#F43F5E';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, obs.radius - 2, i * (Math.PI / 2), i * (Math.PI / 2) + 0.55);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 10, obs.radius * 0.95, obs.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    if (trackId === 'city') {
      ctx.fillStyle = '#F97316';
      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -obs.radius);
      ctx.lineTo(obs.radius * 0.9, obs.radius * 0.7);
      ctx.lineTo(-obs.radius * 0.9, obs.radius * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-obs.radius * 0.42, -obs.radius * 0.15, obs.radius * 0.84, 7);
    } else if (trackId === 'icecream') {
      // Translucent Ice Cube
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 3;
      drawRoundedRect(
        ctx,
        -obs.radius * 0.85,
        -obs.radius * 0.85,
        obs.radius * 1.7,
        obs.radius * 1.7,
        6
      );
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-obs.radius * 0.4, -obs.radius * 0.45);
      ctx.lineTo(obs.radius * 0.35, -obs.radius * 0.45);
      ctx.stroke();
    } else if (trackId === 'neon') {
      // Holographic Laser Barrier
      ctx.fillStyle = '#1E1B4B';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -obs.radius * 0.95, -obs.radius * 0.6, obs.radius * 1.9, obs.radius * 1.2, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E879F9';
      ctx.fillRect(-obs.radius * 0.6, -3, obs.radius * 1.2, 6);
    } else {
      ctx.fillStyle =
        trackId === 'dessert' || trackId === 'chocolate'
          ? '#78350F'
          : trackId === 'volcano'
          ? '#991B1B'
          : '#F43F5E';
      ctx.strokeStyle = '#1E1B4B';
      ctx.lineWidth = 3;
      drawRoundedRect(
        ctx,
        -obs.radius * 0.85,
        -obs.radius * 0.85,
        obs.radius * 1.7,
        obs.radius * 1.7,
        8
      );
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-obs.radius * 0.38, -obs.radius * 0.38);
      ctx.lineTo(obs.radius * 0.38, obs.radius * 0.38);
      ctx.moveTo(obs.radius * 0.38, -obs.radius * 0.38);
      ctx.lineTo(-obs.radius * 0.38, obs.radius * 0.38);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderTrackBackdropAccents(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState,
  minDist: number,
  maxDist: number,
  sliceStep: number,
  startSlice: number,
  worldToScreen: (wx: number, d: number) => [number, number]
): void {
  const track = TRACKS[state.trackId];

  // Alternating terrain bands
  for (let d = startSlice; d < maxDist; d += sliceStep * 3) {
    const bandIdx = Math.floor(d / (sliceStep * 3));
    if (bandIdx % 2 === 0) {
      const [, yTop] = worldToScreen(0, d + sliceStep * 3);
      const [, yBot] = worldToScreen(0, d);
      ctx.fillStyle = track.grassColorB;
      ctx.fillRect(-40, yTop, width + 80, yBot - yTop + 1);
    }
  }

  // Track-specific world surface signature
  if (state.trackId === 'candy') {
    // Pastel sugar dots & frosted stepping stones on shoulders
    ctx.save();
    for (let d = startSlice; d < maxDist; d += sliceStep * 3) {
      const idx = Math.floor(d / (sliceStep * 3));
      const cx = calculateRoadCenterX(Math.max(0, d), state.trackId, state.trackLength);
      const side = idx % 2 === 0 ? -1 : 1;
      const [sx, sy] = worldToScreen(cx + side * (track.roadHalfWidth + 145), d);
      ctx.fillStyle = idx % 4 === 0 ? 'rgba(255, 255, 255, 0.45)' : 'rgba(244, 63, 94, 0.16)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 36, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (state.trackId === 'city') {
    // Sidewalk paving slabs flanking Fast Food City highway
    ctx.save();
    const halfW = track.roadHalfWidth;
    for (let d = startSlice; d < maxDist; d += sliceStep * 2) {
      const dNext = d + sliceStep * 2;
      const cx1 = calculateRoadCenterX(Math.max(0, d), state.trackId, state.trackLength);
      const cx2 = calculateRoadCenterX(Math.max(0, dNext), state.trackId, state.trackLength);
      const [sx1, sy1] = worldToScreen(cx1, d);
      const [sx2, sy2] = worldToScreen(cx2, dNext);
      const sw = 120 * (state.cameraZoom ?? 1);
      const curbOffset = (halfW + 24) * (state.cameraZoom ?? 1);
      ctx.fillStyle = Math.floor(d / (sliceStep * 2)) % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(250,204,21,0.06)';
      ctx.beginPath();
      ctx.moveTo(sx2 - curbOffset - sw, sy2);
      ctx.lineTo(sx2 - curbOffset, sy2);
      ctx.lineTo(sx1 - curbOffset, sy1 + 1);
      ctx.lineTo(sx1 - curbOffset - sw, sy1 + 1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx2 + curbOffset, sy2);
      ctx.lineTo(sx2 + curbOffset + sw, sy2);
      ctx.lineTo(sx1 + curbOffset + sw, sy1 + 1);
      ctx.lineTo(sx1 + curbOffset, sy1 + 1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else if (state.trackId === 'dessert') {
    // Soft golden graham-cracker sand dune waves flanking the track
    ctx.save();
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.16)';
    ctx.lineWidth = 4;
    for (let d = startSlice; d < maxDist; d += sliceStep * 4) {
      const [, sy] = worldToScreen(0, d);
      ctx.beginPath();
      for (let gx = 0; gx <= width + 60; gx += 60) {
        const wy = sy + Math.sin(gx * 0.015 + d * 0.008) * 14;
        if (gx === 0) ctx.moveTo(gx, wy);
        else ctx.lineTo(gx, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (state.trackId === 'icecream') {
    // Frosted snow drifts along the glacier edges
    ctx.save();
    for (let d = startSlice; d < maxDist; d += sliceStep * 3) {
      const idx = Math.floor(d / (sliceStep * 3));
      const cx = calculateRoadCenterX(Math.max(0, d), state.trackId, state.trackLength);
      const side = idx % 2 === 0 ? -1 : 1;
      const [sx, sy] = worldToScreen(cx + side * (track.roadHalfWidth + 130), d);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 52, 20, 0.12 * side, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (state.trackId === 'chocolate') {
    // Flowing liquid chocolate rivers flanking both sides of the mountain pass!
    const halfW = track.roadHalfWidth;
    for (let d = startSlice; d < maxDist; d += sliceStep) {
      const dNext = d + sliceStep;
      const cx1 = calculateRoadCenterX(Math.max(0, d), state.trackId, state.trackLength);
      const cx2 = calculateRoadCenterX(Math.max(0, dNext), state.trackId, state.trackLength);
      const [sx1, sy1] = worldToScreen(cx1, d);
      const [sx2, sy2] = worldToScreen(cx2, dNext);

      const zoom = state.cameraZoom ?? 1;
      const riverOffset = (halfW + 84) * zoom;
      const riverW = 86 * zoom;
      const wave1 = Math.sin(d * 0.015 + state.time * 3) * 6 * zoom;
      const wave2 = Math.sin(dNext * 0.015 + state.time * 3) * 6 * zoom;

      ctx.fillStyle = '#3E1B08';
      ctx.beginPath();
      ctx.moveTo(sx2 - riverOffset - riverW + wave2, sy2 - 1.5);
      ctx.lineTo(sx2 - riverOffset + wave2, sy2 - 1.5);
      ctx.lineTo(sx1 - riverOffset + wave1, sy1 + 2.5);
      ctx.lineTo(sx1 - riverOffset - riverW + wave1, sy1 + 2.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(sx2 + riverOffset - wave2, sy2);
      ctx.lineTo(sx2 + riverOffset + riverW - wave2, sy2);
      ctx.lineTo(sx1 + riverOffset + riverW - wave1, sy1 + 1);
      ctx.lineTo(sx1 + riverOffset - wave1, sy1 + 1);
      ctx.closePath();
      ctx.fill();

      if (Math.floor(d / sliceStep) % 2 === 0) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.fillRect(sx1 - riverOffset - riverW * 0.6 + wave1, sy1 - 5 * zoom, 10 * zoom, 12 * zoom);
        ctx.fillRect(sx1 + riverOffset + riverW * 0.45 - wave1, sy1 - 5 * zoom, 10 * zoom, 12 * zoom);
      }
    }
  } else if (state.trackId === 'neon') {
    // Glowing cyber grid lines across the dark ground
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.18)';
    ctx.lineWidth = 1.5;
    for (let d = startSlice; d < maxDist; d += sliceStep * 3) {
      const [, sy] = worldToScreen(0, d);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    }
    for (let gx = (width / 2) % 100; gx < width; gx += 100) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    ctx.restore();
  } else if (state.trackId === 'kitchen') {
    // Subtle checkerboard countertop tiles outside road
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    const tileH = sliceStep * 2;
    for (let d = startSlice; d < maxDist; d += tileH) {
      const row = Math.floor(d / tileH);
      const [, sy] = worldToScreen(0, d);
      const [, syNext] = worldToScreen(0, d + tileH);
      const hPx = Math.abs(sy - syNext) + 1;
      for (let col = 0; col < Math.ceil(width / 80); col++) {
        if ((row + col) % 2 === 0) {
          ctx.fillRect(col * 80, syNext, 80, hPx);
        }
      }
    }
    ctx.restore();
  } else if (state.trackId === 'volcano') {
    // Glowing magma pools and fissures outside the road
    ctx.save();
    for (let d = startSlice; d < maxDist; d += sliceStep * 3) {
      const idx = Math.floor(d / (sliceStep * 3));
      const cx = calculateRoadCenterX(Math.max(0, d), state.trackId, state.trackLength);
      const side = idx % 2 === 0 ? -1 : 1;
      const [lx, ly] = worldToScreen(cx + side * (track.roadHalfWidth + 150), d);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(251, 146, 60, 0.34)' : 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 48, 18, 0.2 * side, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function renderWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  weather: WeatherKind,
  time: number
): void {
  if (weather === 'none') return;

  ctx.save();
  if (weather === 'snow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 42; i++) {
      const x = ((i * 97 + time * (24 + (i % 5) * 8) + Math.sin(time * 1.5 + i) * 18) % (width + 40)) - 20;
      const y = ((i * 73 + time * (95 + (i % 4) * 28)) % (height + 40)) - 20;
      const r = 2.2 + (i % 3) * 1.4;
      ctx.beginPath();
      ctx.arc(x < 0 ? x + width : x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'sprinkles') {
    const colors = ['#F472B6', '#FACC15', '#38BDF8', '#4ADE80', '#FFFFFF'];
    for (let i = 0; i < 28; i++) {
      const x = (i * 113 + Math.sin(time + i) * 22) % width;
      const y = (i * 67 + time * (75 + (i % 3) * 25)) % height;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 2 + i);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.65;
      ctx.fillRect(-4, -1.8, 8, 3.6);
      ctx.restore();
    }
  } else if (weather === 'embers') {
    for (let i = 0; i < 34; i++) {
      const x = (i * 89 + Math.sin(time * 2.5 + i) * 24) % width;
      const rawY = height - ((i * 61 + time * (110 + (i % 4) * 35)) % (height + 30));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.82)' : 'rgba(250, 204, 21, 0.85)';
      ctx.beginPath();
      ctx.arc(x, rawY, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'sand') {
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      const x = (i * 127 + time * 260) % (width + 120) - 60;
      const y = (i * 83 + time * 40) % height;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 42, y + 6);
      ctx.stroke();
    }
  } else if (weather === 'steam') {
    for (let i = 0; i < 16; i++) {
      const x = (i * 149 + Math.sin(time + i) * 30) % width;
      const y = height - ((i * 91 + time * 55) % (height + 80));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(x, y, 20 + (i % 4) * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'neon_rain') {
    ctx.lineWidth = 2;
    for (let i = 0; i < 36; i++) {
      const x = (i * 93 + time * 60) % width;
      const y = (i * 79 + time * 520) % height;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(34, 211, 238, 0.45)' : 'rgba(232, 121, 249, 0.45)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 22);
      ctx.stroke();
    }
  } else if (weather === 'cocoa_mist') {
    for (let i = 0; i < 20; i++) {
      const x = (i * 131 + Math.sin(time * 0.9 + i) * 28) % width;
      const y = (i * 77 + time * 48) % height;
      ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
      ctx.beginPath();
      ctx.arc(x, y, 3.5 + (i % 3) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function renderRaceFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RenderState
): void {
  const track = TRACKS[state.trackId];
  const zoom = state.cameraZoom ?? 0.72;
  const playerScreenY = height * 0.74;

  ctx.fillStyle = track.grassColorA;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(state.shakeX, state.shakeY);

  const worldToScreen = (worldX: number, dist: number): [number, number] => {
    const sx = width / 2 + (worldX - state.cameraX) * zoom;
    const sy = playerScreenY - (dist - state.cameraDistance) * zoom;
    return [sx, sy];
  };

  const visibleBackDist = (height - playerScreenY) / zoom + 200;
  const visibleAheadDist = playerScreenY / zoom + 240;
  const minDist = Math.max(-240, state.cameraDistance - visibleBackDist);
  const maxDist = Math.min(state.trackLength + 600, state.cameraDistance + visibleAheadDist);
  const sliceStep = 56;
  const startSlice = Math.floor(minDist / sliceStep) * sliceStep;

  // 1. Terrain bands & track-specific surface effects
  renderTrackBackdropAccents(
    ctx,
    width,
    height,
    state,
    minDist,
    maxDist,
    sliceStep,
    startSlice,
    worldToScreen
  );

  // 2. Wide 4-lane road, curbs, and track-specific surface details (clean layered passes = zero seams)
  const halfW = track.roadHalfWidth * zoom;
  const curbW = 22 * zoom;
  const slices: Array<{ d: number; sx1: number; sy1: number; sx2: number; sy2: number; segIndex: number; isEven: boolean }> = [];
  for (let d = startSlice; d < maxDist; d += sliceStep) {
    const dNext = d + sliceStep;
    const cx1 = calculateRoadCenterX(Math.max(0, d), state.trackId, state.trackLength);
    const cx2 = calculateRoadCenterX(Math.max(0, dNext), state.trackId, state.trackLength);
    const [sx1, sy1] = worldToScreen(cx1, d);
    const [sx2, sy2] = worldToScreen(cx2, dNext);
    const segIndex = Math.floor(d / sliceStep);
    slices.push({ d, sx1, sy1, sx2, sy2, segIndex, isEven: Math.abs(segIndex) % 2 === 0 });
  }

  // Pass A: Outer shoulder shadows
  ctx.fillStyle = state.trackId === 'neon' ? 'rgba(232, 121, 249, 0.24)' : 'rgba(0,0,0,0.16)';
  for (const s of slices) {
    ctx.beginPath();
    ctx.moveTo(s.sx2 - halfW - curbW - 10 * zoom, s.sy2 - 1);
    ctx.lineTo(s.sx2 + halfW + curbW + 10 * zoom, s.sy2 - 1);
    ctx.lineTo(s.sx1 + halfW + curbW + 10 * zoom, s.sy1 + 1.5);
    ctx.lineTo(s.sx1 - halfW - curbW - 10 * zoom, s.sy1 + 1.5);
    ctx.closePath();
    ctx.fill();
  }

  // Pass B: Alternating curbs
  for (const s of slices) {
    ctx.fillStyle = s.isEven ? track.curbColorA : track.curbColorB;
    ctx.beginPath();
    ctx.moveTo(s.sx2 - halfW - curbW, s.sy2 - 1);
    ctx.lineTo(s.sx2 + halfW + curbW, s.sy2 - 1);
    ctx.lineTo(s.sx1 + halfW + curbW, s.sy1 + 1.5);
    ctx.lineTo(s.sx1 - halfW - curbW, s.sy1 + 1.5);
    ctx.closePath();
    ctx.fill();
  }

  // Pass C: Continuous road surface (single seamless polygon)
  if (slices.length > 0) {
    ctx.fillStyle = track.roadColor;
    ctx.beginPath();
    ctx.moveTo(slices[0].sx1 - halfW, slices[0].sy1 + 2);
    for (const s of slices) {
      ctx.lineTo(s.sx2 - halfW, s.sy2 - 1);
    }
    for (let i = slices.length - 1; i >= 0; i--) {
      ctx.lineTo(slices[i].sx2 + halfW, slices[i].sy2 - 1);
    }
    ctx.lineTo(slices[0].sx1 + halfW, slices[0].sy1 + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Pass D: Road sheen accents, outer rails, and 4-lane dividers
  for (const s of slices) {
    if (state.trackId === 'icecream' && s.segIndex % 3 === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.moveTo(s.sx2 - halfW * 0.72, s.sy2 - 0.5);
      ctx.lineTo(s.sx2 - halfW * 0.42, s.sy2 - 0.5);
      ctx.lineTo(s.sx1 - halfW * 0.52, s.sy1 + 0.5);
      ctx.lineTo(s.sx1 - halfW * 0.82, s.sy1 + 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (state.trackId === 'candy' && s.isEven) {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.1)';
      ctx.beginPath();
      ctx.moveTo(s.sx2 - halfW, s.sy2);
      ctx.lineTo(s.sx2 + halfW, s.sy2);
      ctx.lineTo(s.sx1 + halfW, s.sy1);
      ctx.lineTo(s.sx1 - halfW, s.sy1);
      ctx.closePath();
      ctx.fill();
    } else if (state.trackId === 'volcano' && s.segIndex % 4 === 0) {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
      ctx.beginPath();
      ctx.moveTo(s.sx2 - halfW * 0.9, s.sy2);
      ctx.lineTo(s.sx2 + halfW * 0.9, s.sy2);
      ctx.lineTo(s.sx1 + halfW * 0.9, s.sy1);
      ctx.lineTo(s.sx1 - halfW * 0.9, s.sy1);
      ctx.closePath();
      ctx.fill();
    }

    if (state.trackId === 'neon') {
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = Math.max(2, 3.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(s.sx2 - halfW + 4 * zoom, s.sy2);
      ctx.lineTo(s.sx1 - halfW + 4 * zoom, s.sy1);
      ctx.moveTo(s.sx2 + halfW - 4 * zoom, s.sy2);
      ctx.lineTo(s.sx1 + halfW - 4 * zoom, s.sy1);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = Math.max(1.2, 2.2 * zoom);
      ctx.beginPath();
      ctx.moveTo(s.sx2 - halfW + 5 * zoom, s.sy2);
      ctx.lineTo(s.sx1 - halfW + 5 * zoom, s.sy1);
      ctx.moveTo(s.sx2 + halfW - 5 * zoom, s.sy2);
      ctx.lineTo(s.sx1 + halfW - 5 * zoom, s.sy1);
      ctx.stroke();
    }

    if (s.isEven) {
      ctx.fillStyle = track.roadStripeColor;
      for (const laneFrac of [-0.5, 0, 0.5]) {
        const laneX = halfW * laneFrac;
        const stripeW = (laneFrac === 0 ? 4.2 : 2.8) * zoom;
        ctx.globalAlpha = laneFrac === 0 ? 0.92 : 0.62;
        ctx.beginPath();
        ctx.moveTo(s.sx2 + laneX - stripeW, s.sy2 + 3 * zoom);
        ctx.lineTo(s.sx2 + laneX + stripeW, s.sy2 + 3 * zoom);
        ctx.lineTo(s.sx1 + laneX + stripeW, s.sy1 - 3 * zoom);
        ctx.lineTo(s.sx1 + laneX - stripeW, s.sy1 - 3 * zoom);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  // 3. Two-layer Roadside Scenery Decorations
  for (const deco of state.decorations) {
    if (deco.distance < minDist - 80 || deco.distance > maxDist + 80) continue;
    const cx = calculateRoadCenterX(deco.distance, state.trackId, state.trackLength);
    const xWorld = cx + deco.side * (track.roadHalfWidth + 22 + deco.offsetFromCurb);
    const [dx, dy] = worldToScreen(xWorld, deco.distance);
    if (dx > -100 && dx < width + 100 && dy > -100 && dy < height + 100) {
      drawTrackProp(
        ctx,
        state.trackId,
        dx,
        dy,
        deco.variant,
        deco.scale * zoom * 1.08,
        deco.id,
        state.time
      );
    }
  }

  // 4. Start Line & Finish Line
  const drawCheckeredBanner = (dist: number, isFinish: boolean) => {
    if (dist < minDist - 80 || dist > maxDist + 80) return;
    const cx = calculateRoadCenterX(dist, state.trackId, state.trackLength);
    const [sx, sy] = worldToScreen(cx, dist);
    const sqSize = Math.max(10, 22 * zoom);
    const cols = Math.floor((halfW * 2) / sqSize);
    const startX = sx - (cols * sqSize) / 2;

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#FFFFFF' : '#0F172A';
        ctx.fillRect(startX + col * sqSize, sy - row * sqSize, sqSize, sqSize);
      }
    }

    if (isFinish) {
      const poleW = 14 * zoom;
      const poleH = 88 * zoom;
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(sx - halfW - poleW, sy - poleH, poleW, poleH);
      ctx.fillRect(sx + halfW, sy - poleH, poleW, poleH);

      ctx.fillStyle = '#0F172A';
      drawRoundedRect(ctx, sx - halfW - 10 * zoom, sy - poleH - 18 * zoom, halfW * 2 + 20 * zoom, 38 * zoom, 8 * zoom);
      ctx.fill();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = Math.max(2, 3.5 * zoom);
      ctx.stroke();

      ctx.font = `700 ${Math.max(14, Math.round(24 * zoom))}px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FACC15';
      ctx.fillText('FINISH', sx, sy - poleH + 9 * zoom);
    }
  };

  drawCheckeredBanner(90, false);
  drawCheckeredBanner(state.trackLength, true);

  // 5. Boost Pads
  for (const pad of state.boostPads) {
    if (pad.distance < minDist || pad.distance > maxDist) continue;
    const cx = calculateRoadCenterX(pad.distance, state.trackId, state.trackLength);
    const [px, py] = worldToScreen(cx + pad.laneOffset, pad.distance);

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(zoom, zoom);
    ctx.fillStyle =
      state.trackId === 'neon' ? 'rgba(232, 121, 249, 0.36)' : 'rgba(14, 165, 233, 0.32)';
    drawRoundedRect(ctx, -pad.width / 2, -pad.length / 2, pad.width, pad.length, 12);
    ctx.fill();

    const pulse = (state.time * 4) % 1;
    for (let i = 0; i < 3; i++) {
      const cy = pad.length / 2 - 16 - i * 24 - pulse * 12;
      if (cy < -pad.length / 2 + 8 || cy > pad.length / 2 - 6) continue;
      ctx.strokeStyle = i === 1 ? '#FDE047' : '#38BDF8';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-18, cy + 8);
      ctx.lineTo(0, cy - 6);
      ctx.lineTo(18, cy + 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 6. Coins
  for (const coin of state.coins) {
    if (coin.collected) continue;
    if (coin.distance < minDist || coin.distance > maxDist) continue;
    const cx = calculateRoadCenterX(coin.distance, state.trackId, state.trackLength);
    const [sx, sy] = worldToScreen(cx + coin.laneOffset, coin.distance);
    const spinScale = 0.45 + 0.55 * Math.abs(Math.cos(state.time * 4.5 + coin.bobPhase));
    const bobY = Math.sin(state.time * 5 + coin.bobPhase) * 3;

    ctx.save();
    ctx.translate(sx, sy + bobY * zoom);
    ctx.scale(zoom, zoom);

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 14 - bobY, 11 * spinScale, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(spinScale, 1);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#B45309';
    ctx.font = '700 12px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
    ctx.restore();
  }

  // 7. Obstacles
  for (const obs of state.obstacles) {
    if (obs.distance < minDist || obs.distance > maxDist) continue;
    const cx = calculateRoadCenterX(obs.distance, state.trackId, state.trackLength);
    const [ox, oy] = worldToScreen(cx + obs.laneOffset, obs.distance);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(zoom, zoom);
    drawObstacle(ctx, obs, 0, 0, state.trackId, state.time);
    ctx.restore();
  }

  // 8. Pooled Particles
  for (const p of state.particles) {
    if (!p.active) continue;
    const [px, py] = worldToScreen(p.x, p.y);
    if (py < -40 || py > height + 40) continue;
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    const ps = p.size * zoom;
    if (p.shape === 'rect') {
      ctx.fillRect(px - ps / 2, py - ps / 2, ps, ps);
    } else {
      ctx.beginPath();
      ctx.arc(px, py, ps, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 9. Racers (sorted top-to-bottom, slightly boosted scale for instant clarity)
  const sortedByY = [...state.racers].sort((a, b) => b.distance - a.distance);
  for (const r of sortedByY) {
    if (r.distance < minDist - 80 || r.distance > maxDist + 80) continue;
    ctx.save();
    if (r.hitTimer > 0 && Math.floor(state.time * 22) % 2 === 0 && r.hitFlash <= 0) {
      ctx.globalAlpha = 0.55;
    }
    const [rx, ry] = worldToScreen(r.worldX, r.distance);
    drawFoodCharacter(ctx, r.id, {
      x: rx,
      y: ry,
      scale: Math.max(0.68, zoom * 1.12),
      leanAngle: r.leanAngle,
      squashX: r.squashX,
      squashY: r.squashY,
      animPhase: r.animPhase,
      boosting: r.boostTimer > 0,
      hitFlash: r.hitFlash,
      blink: false,
      showNameTag: true,
      isPlayer: r.isPlayer,
      isRemote: Boolean(r.isRemote),
      displayName: r.name,
      playerIndex: r.playerIndex,
      team: state.isTeamMode ? r.team : null,
      time: state.time,
    });
    ctx.restore();
  }

  // 10. Floating Callouts
  for (const c of state.callouts) {
    if (!c.active) continue;
    const [cx, cy] = worldToScreen(c.x, c.y);
    const alpha = Math.min(1, (c.life / c.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.max(13, Math.round(20 * zoom))}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0F172A';
    ctx.strokeText(c.text, cx, cy);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, cx, cy);
    ctx.restore();
  }

  ctx.restore();

  // 11. Track Weather Layer
  renderWeatherOverlay(ctx, width, height, state.weather, state.time);

  // 12. Screen-space Speed Lines
  if (state.playerBoosting || state.playerSpeedRatio > 0.85) {
    const intensity = state.playerBoosting ? 1 : (state.playerSpeedRatio - 0.85) / 0.15;
    ctx.save();
    ctx.strokeStyle = state.playerBoosting
      ? `rgba(253, 224, 71, ${0.35 * intensity})`
      : `rgba(255, 255, 255, ${0.2 * intensity})`;
    ctx.lineWidth = state.playerBoosting ? 3 : 2;
    const lineCount = state.playerBoosting ? 18 : 10;
    for (let i = 0; i < lineCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const xPos =
        side === 1
          ? width * 0.82 + ((i * 37) % Math.max(40, width * 0.16))
          : width * 0.18 - ((i * 37) % Math.max(40, width * 0.16));
      const yOffset = ((state.time * 1600 + i * 190) % (height + 160)) - 80;
      ctx.beginPath();
      ctx.moveTo(xPos, yOffset);
      ctx.lineTo(xPos, yOffset + (state.playerBoosting ? 90 : 50));
      ctx.stroke();
    }
    ctx.restore();
  }
}
