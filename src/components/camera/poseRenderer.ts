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

export interface DrawPoseOptions {
  isFramingOk: boolean;
  angleLabel?: string | null;
  angleJointIdx?: number;
  sprintLines?: { startX: number; finishX: number };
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

  if (!landmarks || landmarks.length < 29) return;

  // High-contrast skeleton lines inside the dark camera viewport
  const lineColor = options.isFramingOk ? '#34D399' : '#FBBF24';
  ctx.save();
  ctx.lineWidth = 3;
  ctx.strokeStyle = lineColor;

  for (const [aIdx, bIdx] of POSE_CONNECTIONS) {
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (!a || !b) continue;
    if ((a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
  }

  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const vis = lm.visibility ?? 1;
    if (vis < 0.35) continue;
    ctx.fillStyle = vis >= 0.6 ? '#FFFFFF' : '#D83D3D';
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (options.angleLabel && options.angleJointIdx !== undefined) {
    const joint = landmarks[options.angleJointIdx];
    if (joint) {
      const jx = joint.x * width + 12;
      const jy = joint.y * height - 10;
      ctx.fillStyle = 'rgba(32, 33, 30, 0.88)';
      ctx.fillRect(jx - 4, jy - 18, 72, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(options.angleLabel, jx, jy);
    }
  }

  ctx.restore();
}
