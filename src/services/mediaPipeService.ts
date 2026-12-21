import { FilesetResolver, PoseLandmarker, PoseLandmarkerResult } from '@mediapipe/tasks-vision';

const BASE_URL = (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');
export const MEDIAPIPE_WASM_PATH = `${BASE_URL}mediapipe/wasm`;
export const MEDIAPIPE_MODEL_PATH = `${BASE_URL}mediapipe/pose_landmarker_lite.task`;

export type ModelLoadProgressCallback = (pct: number, label: string) => void;

/**
 * Loads MediaPipe PoseLandmarker using locally hosted WASM and model assets
 * in VIDEO running mode for real-time and uploaded-video frame analysis.
 */
export async function createPoseLandmarker(
  onProgress?: ModelLoadProgressCallback
): Promise<PoseLandmarker> {
  onProgress?.(15, 'Initializing MediaPipe WASM runtime...');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);

  onProgress?.(55, 'Loading local Pose Landmarker model...');
  const landmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: MEDIAPIPE_MODEL_PATH,
      delegate: 'GPU',
    },
    runningMode: 'VIDEO',
    numPoses: 2,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  }).catch(async () => {
    // Fallback to CPU delegate if WebGL/GPU delegate fails on a device
    onProgress?.(70, 'Falling back to CPU delegate...');
    return PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MEDIAPIPE_MODEL_PATH,
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numPoses: 2,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  });

  onProgress?.(100, 'Pose Landmarker ready');
  return landmarker;
}

export function detectPoseForVideo(
  landmarker: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number
): PoseLandmarkerResult {
  return landmarker.detectForVideo(video, timestampMs);
}

export function disposePoseLandmarker(landmarker: PoseLandmarker | null): void {
  if (!landmarker) return;
  try {
    landmarker.close();
  } catch {
    // Ignore already-closed instance
  }
}
