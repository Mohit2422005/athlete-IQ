import { useReducedMotion } from 'motion/react';
import { Component, lazy, ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { Hero3DFallback } from './Hero3DFallback';

const Hero3DCanvas = lazy(() => import('./Hero3DCanvas'));

interface ErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function isWebGLSupported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

interface Hero3DStageProps {
  badgeText?: string;
  statusText?: string;
  telemetryChips?: string[];
}

export function Hero3DStage({
  badgeText = '3D BIOMECHANICS ENGINE',
  statusText = 'READY',
  telemetryChips = ['33 Pose Landmarks', 'Live Form Check', 'Offline AI'],
}: Hero3DStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [webglOk] = useState(() => isWebGLSupported());
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => (typeof document !== 'undefined' ? document.visibilityState === 'visible' : true)
  );

  useEffect(() => {
    const onVisibility = () => {
      setTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldAnimate = Boolean(!reducedMotion && inView && tabVisible);
  const fallback = <Hero3DFallback badgeText={badgeText} statusText={statusText} />;

  return (
    <div ref={containerRef} className="hero-3d-stage">
      <div className="hero-3d-overlay-top">
        <span className="badge badge-neutral">{badgeText}</span>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontWeight: 800,
            fontSize: '0.82rem',
            color: 'var(--perf-green)',
          }}
        >
          {statusText}
        </span>
      </div>

      <div className="hero-3d-canvas-wrap">
        {webglOk ? (
          <WebGLErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <Hero3DCanvas animate={shouldAnimate} />
            </Suspense>
          </WebGLErrorBoundary>
        ) : (
          fallback
        )}
      </div>

      <div className="hero-3d-overlay-bottom">
        {telemetryChips.map((chip) => (
          <span key={chip} className="badge badge-neutral" style={{ background: 'rgba(255,255,255,0.88)' }}>
            {chip}
          </span>
        ))}
      </div>
    </div>
  );
}
