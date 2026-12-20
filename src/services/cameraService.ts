import { I18N_MAP } from '../config/i18n';
import { LanguageCode } from '../types/athlete';

export type CameraErrorCode = 'denied' | 'unavailable' | 'busy' | 'unknown';

export interface CameraStartResult {
  stream: MediaStream;
  stop: () => void;
}

export function mapCameraError(err: unknown, language: LanguageCode): { code: CameraErrorCode; message: string } {
  const strings = I18N_MAP[language];
  const name = err instanceof Error ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return { code: 'denied', message: strings.cameraDenied };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      code: 'busy',
      message: 'Camera is busy or locked by another app/tab. Close other camera apps and retry.',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return { code: 'unavailable', message: strings.cameraUnavailable };
  }
  return {
    code: 'unknown',
    message: err instanceof Error ? err.message : strings.cameraUnavailable,
  };
}

export async function startWebcamStream(
  videoEl: HTMLVideoElement,
  facingMode: 'user' | 'environment' = 'user'
): Promise<CameraStartResult> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('Browser does not support camera access (getUserMedia).');
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode,
        width: { ideal: 960 },
        height: { ideal: 540 },
      },
      audio: false,
    });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      throw err;
    }
    // Fallback to default video constraint for USB/external drivers rejecting facingMode or dimensions
    stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    });
  }

  videoEl.srcObject = stream;
  await videoEl.play();

  const stop = () => {
    stream.getTracks().forEach((t) => t.stop());
    if (videoEl.srcObject === stream) {
      videoEl.srcObject = null;
    }
  };

  return { stream, stop };
}
