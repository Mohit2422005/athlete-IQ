import { PoseLandmark } from '../../types/pose';

/** Standard MediaPipe 33-landmark skeleton connections */
const POSE_CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [27, 29],
  [29, 31],
  [24, 26],
  [26, 28],
  [28, 30],
  [30, 32],
  [0, 11],
  [0, 12],
];

const PULSE_JOINTS = new Set([11, 12, 23, 24, 25, 26, 27, 28]);

export interface DrawPoseOptions {
  isFramingOk: boolean;
  angleLabel?: string | null;
  angleJointIdx?: number;
  atTargetDepth?: boolean;
  pulsePhaseMs?: number;
  feedbackEvent?: 'none' | 'valid_rep' | 'invalid_rep';
  feedbackFlashAgeMs?: number;
  sprintLines?: { startX: number; finishX: number };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawPoseOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: PoseLandmark[] | null,
  options: DrawPoseOptions
): void {
  ctx.clearRect(0, 0, width, height);

  if (options.sprintLines) {
    const sx = options.sprintLines.startX * width;
    const fx = options.sprintLines.finishX * width;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);

    ctx.strokeStyle = '#F15A36';
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
    ctx.stroke();

    ctx.strokeStyle = '#34D399';
    ctx.beginPath();
    ctx.moveTo(fx, 0);
    ctx.lineTo(fx, height);
    ctx.stroke();

    ctx.fillStyle = '#F15A36';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText('START', sx + 6, 22);
    ctx.fillStyle = '#34D399';
    ctx.fillText('FINISH', fx + 6, 22);
    ctx.restore();
  }

  // Real-event viewport border pulse for valid (green) / rejected (red) rep feedback
  const flashAge = options.feedbackFlashAgeMs ?? Infinity;
  if (options.feedbackEvent && options.feedbackEvent !== 'none' && flashAge < 700) {
    const alpha = Math.max(0, 1 - flashAge / 700) * 0.75;
    ctx.save();
    ctx.strokeStyle =
      options.feedbackEvent === 'valid_rep'
        ? `rgba(52, 211, 153, ${alpha})`
        : `rgba(216, 61, 61, ${alpha})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, Math.max(0, width - 8), Math.max(0, height - 8));
    ctx.restore();
  }

  if (!landmarks || landmarks.length < 29) return;

  const isInvalidFlash =
    options.feedbackEvent === 'invalid_rep' && flashAge < 550;
  const lineColor = isInvalidFlash
    ? '#F87171'
    : options.isFramingOk
      ? '#34D399'
      : '#FBBF24';

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft outer aura under bone lines for legibility on varying shirts/lighting
  ctx.lineWidth = 7;
  ctx.strokeStyle = isInvalidFlash
    ? 'rgba(248, 113, 113, 0.24)'
    : options.isFramingOk
      ? 'rgba(52, 211, 153, 0.22)'
      : 'rgba(251, 191, 36, 0.20)';

  for (const [aIdx, bIdx] of POSE_CONNECTIONS) {
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.32 || (b.visibility ?? 1) < 0.32) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
  }

  // Crisp primary bone lines
  ctx.lineWidth = 3;
  ctx.strokeStyle = lineColor;
  for (const [aIdx, bIdx] of POSE_CONNECTIONS) {
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.32 || (b.visibility ?? 1) < 0.32) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
  }

  const pulseCycle = ((options.pulsePhaseMs ?? 0) % 1400) / 1400;
  const pulseRadius = 6 + pulseCycle * 9;
  const pulseAlpha = (1 - pulseCycle) * 0.52;

  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const vis = lm.visibility ?? 1;
    if (vis < 0.32) continue;
    const x = lm.x * width;
    const y = lm.y * height;

    // Subtle tracking pulse ring around major tracked joints & focal joint
    if (options.isFramingOk && (PULSE_JOINTS.has(i) || i === options.angleJointIdx)) {
      ctx.strokeStyle =
        i === options.angleJointIdx
          ? `rgba(241, 90, 54, ${pulseAlpha + 0.12})`
          : `rgba(52, 211, 153, ${pulseAlpha})`;
      ctx.lineWidth = i === options.angleJointIdx ? 2 : 1.3;
      ctx.beginPath();
      ctx.arc(x, y, pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Dark outer collar + bright joint node core
    ctx.fillStyle = '#111311';
    ctx.beginPath();
    ctx.arc(x, y, i === options.angleJointIdx ? 7.2 : 5.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle =
      i === options.angleJointIdx
        ? options.atTargetDepth
          ? '#34D399'
          : '#F15A36'
        : vis >= 0.6
          ? '#FFFFFF'
          : '#FBBF24';
    ctx.beginPath();
    ctx.arc(x, y, i === options.angleJointIdx ? 4.8 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (options.angleLabel && options.angleJointIdx !== undefined) {
    const joint = landmarks[options.angleJointIdx];
    if (joint) {
      const boxW = 72;
      const boxH = 26;
      const jx = Math.min(Math.max(8, joint.x * width + 14), Math.max(8, width - boxW - 8));
      const jy = Math.min(Math.max(boxH + 6, joint.y * height - 10), Math.max(boxH + 6, height - 8));

      ctx.fillStyle = options.atTargetDepth
        ? 'rgba(33, 134, 91, 0.92)'
        : 'rgba(17, 19, 17, 0.90)';
      drawRoundedRect(ctx, jx, jy - boxH + 4, boxW, boxH, 7);
      ctx.fill();

      ctx.strokeStyle = options.atTargetDepth ? '#34D399' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(options.angleLabel, jx + 12, jy - 4);
    }
  }

  ctx.restore();
}
