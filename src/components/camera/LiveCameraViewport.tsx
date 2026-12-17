import { RefObject } from 'react';

interface LiveCameraViewportProps {
  videoRef: RefObject<HTMLVideoElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
  controls?: boolean;
  src?: string;
}

export function LiveCameraViewport({
  videoRef,
  canvasRef,
  controls = false,
  src,
}: LiveCameraViewportProps) {
  return (
    <div className="video-stage">
      <video ref={videoRef} src={src} controls={controls} playsInline muted />
      <canvas ref={canvasRef} style={{ pointerEvents: 'none' }} />
    </div>
  );
}
