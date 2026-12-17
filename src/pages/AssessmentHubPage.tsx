import { Camera, Video } from 'lucide-react';
import { PageId } from '../types/navigation';

interface AssessmentHubPageProps {
  onNavigate: (page: PageId, presetTest?: 'squat' | 'situp' | 'jump' | 'sprint') => void;
}

export function AssessmentHubPage({ onNavigate }: AssessmentHubPageProps) {
  const tests = [
    {
      id: 'squat' as const,
      title: '1. Squat Assessment (Movement Control)',
      mode: 'Live Webcam or Uploaded Video',
      guidance: 'Place camera 2–2.5m away in side or 45° view so hips, knees, and ankles are clearly visible.',
      page: '/athlete/assessments/live' as PageId,
      icon: Camera,
      badge: 'CORE LIVE DEMO',
      badgeClass: 'badge-coral',
    },
    {
      id: 'situp' as const,
      title: '2. Sit-up Assessment (Core Endurance)',
      mode: 'Live Webcam or Uploaded Video',
      guidance: 'Side view required. Ensure shoulder, hip, and bent knee remain in frame throughout.',
      page: '/athlete/assessments/live' as PageId,
      icon: Camera,
      badge: 'SIDE VIEW',
      badgeClass: 'badge-green',
    },
    {
      id: 'jump' as const,
      title: '3. Vertical Jump (Lower-Body Power)',
      mode: 'Uploaded Short Video',
      guidance: 'Record a steady side/front view showing ankles at take-off and landing. Uses h = gT²/8.',
      page: '/athlete/assessments/video' as PageId,
      icon: Video,
      badge: 'FLIGHT TIME',
      badgeClass: 'badge-amber',
    },
    {
      id: 'sprint' as const,
      title: '4. Short Sprint (Speed)',
      mode: 'Uploaded Short Video',
      guidance: 'Side-on view of a measured course (e.g., 15m or 20m). Mark start & finish lines on video.',
      page: '/athlete/assessments/video' as PageId,
      icon: Video,
      badge: 'HIP TRACKING',
      badgeClass: 'badge-neutral',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">Fitness Assessment Hub</h1>
        <p className="editorial-subtitle">
          Select one of the four standardized grassroots biomechanics tests.
        </p>
      </div>

      <div className="grid-2">
        {tests.map((t) => {
          const Icon = t.icon;
          return (
            <div className="card" key={t.id}>
              <div className="card-header">
                <h3 className="card-title">{t.title}</h3>
                <span className={`badge ${t.badgeClass}`}>{t.badge}</span>
              </div>
              <p className="muted" style={{ marginTop: 0 }}>
                <strong>Mode:</strong> {t.mode}
              </p>
              <p className="muted">{t.guidance}</p>
              <button
                className="btn btn-primary"
                onClick={() => onNavigate(t.page, t.id)}
              >
                <Icon size={16} /> Launch {t.id.toUpperCase()} Test
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
