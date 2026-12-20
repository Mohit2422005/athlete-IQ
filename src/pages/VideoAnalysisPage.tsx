import { PoseLandmarker } from '@mediapipe/tasks-vision';
import { AlertTriangle, CheckCircle2, Play, Save, Upload } from 'lucide-react';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { LiveCameraViewport } from '../components/camera/LiveCameraViewport';
import { drawPoseOverlay } from '../components/camera/poseRenderer';
import { StateBanner } from '../components/common/StateBanner';
import { evaluateCameraQuality } from '../engine/cameraQuality';
import { analyzeVerticalJump, JumpFrameSample } from '../engine/jumpAnalyzer';
import { computeAssessmentReliability } from '../engine/reliability';
import { analyzeSprintVideo, SprintFrameSample } from '../engine/sprintAnalyzer';
import {
  createPoseLandmarker,
  detectPoseForVideo,
  disposePoseLandmarker,
} from '../services/mediaPipeService';
import { AssessmentRecord, AthleteProfile, LanguageCode } from '../types/athlete';
import { JumpAnalysisResult, PoseLandmark, SprintAnalysisResult } from '../types/pose';

interface VideoAnalysisPageProps {
  activeAthlete: AthleteProfile | null;
  language: LanguageCode;
  initialTest: 'jump' | 'sprint';
  onSaveAssessment: (record: AssessmentRecord) => void;
}

export function VideoAnalysisPage({
  activeAthlete,
  language,
  initialTest,
  onSaveAssessment,
}: VideoAnalysisPageProps) {
  const [testType, setTestType] = useState<'jump' | 'sprint'>(initialTest);
  const [distanceM, setDistanceM] = useState(20);
  const [startX, setStartX] = useState(0.2);
  const [finishX, setFinishX] = useState(0.82);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Upload a short MP4/WebM video to analyze.');
  const [jumpResult, setJumpResult] = useState<JumpAnalysisResult | null>(null);
  const [sprintResult, setSprintResult] = useState<SprintAnalysisResult | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const landmarkerLastTsRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const statsRef = useRef({
    totalFrames: 0,
    trackedFrames: 0,
    framingPassFrames: 0,
    visibilitySum: 0,
    multiPersonFrames: 0,
  });

  useEffect(() => {
    setTestType(initialTest);
  }, [initialTest]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      disposePoseLandmarker(landmarkerRef.current);
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (canvas.width === 0 || canvas.height === 0) {
      canvas.width = 960;
      canvas.height = 540;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (testType !== 'sprint') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    drawPoseOverlay(ctx, canvas.width, canvas.height, null, {
      isFramingOk: true,
      sprintLines: { startX, finishX },
    });
  }, [startX, finishX, testType]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setJumpResult(null);
    setSprintResult(null);
    setSavedMsg(null);
    setStatusMsg(`Loaded "${file.name}". Adjust settings if needed and click Analyze Video.`);
    e.target.value = '';
  };

  const handleAnalyze = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !videoUrl) return;

    setAnalyzing(true);
    setSavedMsg(null);
    setStatusMsg('Loading local MediaPipe Pose model...');

    try {
      if (!landmarkerRef.current) {
        landmarkerRef.current = await createPoseLandmarker((_, label) => setStatusMsg(label));
      }
      const landmarker = landmarkerRef.current;

      statsRef.current = {
        totalFrames: 0,
        trackedFrames: 0,
        framingPassFrames: 0,
        visibilitySum: 0,
        multiPersonFrames: 0,
      };

      const jumpSamples: JumpFrameSample[] = [];
      const sprintSamples: SprintFrameSample[] = [];

      video.pause();
      video.loop = false;
      video.muted = true;
      video.playsInline = true;
      if (video.readyState < 2) {
        await new Promise<void>((resolve) => {
          const onReady = () => {
            video.removeEventListener('loadeddata', onReady);
            resolve();
          };
          video.addEventListener('loadeddata', onReady);
          window.setTimeout(() => {
            video.removeEventListener('loadeddata', onReady);
            resolve();
          }, 3000);
        });
      }
      video.currentTime = 0;
      await video.play();
      setStatusMsg('Analyzing video frames with MediaPipe Pose...');

      let lastVideoTime = -1;

      await new Promise<void>((resolve) => {
        const step = () => {
          if (video.ended || video.paused) {
            rafRef.current = null;
            resolve();
            return;
          }

          if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            const tsMs = Math.max(
              landmarkerLastTsRef.current + 1,
              Math.round(video.currentTime * 1000) + 1
            );
            landmarkerLastTsRef.current = tsMs;

            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth || 960;
              canvas.height = video.videoHeight || 540;
            }

            const res = detectPoseForVideo(landmarker, video, tsMs);
            const poses = (res.landmarks ?? []) as PoseLandmark[][];
            const q = evaluateCameraQuality(poses);

            const st = statsRef.current;
            st.totalFrames += 1;
            if (q.personDetected) {
              st.trackedFrames += 1;
              st.visibilitySum += q.avgVisibility;
            }
            if (q.multiplePeople) st.multiPersonFrames += 1;
            if (q.isAcceptable) st.framingPassFrames += 1;

            const primary = poses[0] ?? null;
            if (testType === 'jump') {
              jumpSamples.push({ timeSec: video.currentTime, landmarks: primary });
            } else {
              sprintSamples.push({ timeSec: video.currentTime, landmarks: primary });
            }

            const ctx = canvas.getContext('2d');
            if (ctx) {
              drawPoseOverlay(ctx, canvas.width, canvas.height, primary, {
                isFramingOk: q.isAcceptable,
                pulsePhaseMs: tsMs,
                sprintLines: testType === 'sprint' ? { startX, finishX } : undefined,
              });
            }
          }

          rafRef.current = requestAnimationFrame(step);
        };

        rafRef.current = requestAnimationFrame(step);
      });

      if (testType === 'jump') {
        const res = analyzeVerticalJump(jumpSamples);
        setJumpResult(res);
        setStatusMsg(res.reliable ? 'Vertical jump analysis complete.' : 'Jump analysis marked unreliable.');
      } else {
        const res = analyzeSprintVideo(sprintSamples, distanceM, startX, finishX);
        setSprintResult(res);
        setStatusMsg(res.reliable ? 'Sprint analysis complete.' : 'Sprint video rejected as unreliable.');
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Video analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!activeAthlete) {
      setStatusMsg('Register or select an active athlete first.');
      return;
    }

    const st = statsRef.current;
    const reliability = computeAssessmentReliability({
      totalFrames: st.totalFrames,
      trackedFrames: st.trackedFrames,
      framingPassFrames: st.framingPassFrames,
      visibilitySum: st.visibilitySum,
      multiPersonFrames: st.multiPersonFrames,
      discontinuityFrames: 0,
    });

    if (testType === 'jump' && jumpResult?.reliable) {
      onSaveAssessment({
        id: `ASM-${Date.now()}`,
        athleteId: activeAthlete.id,
        testType: 'jump',
        timestamp: new Date().toISOString(),
        inputMode: 'uploaded_video',
        language,
        rawMetrics: {
          flightTimeMs: jumpResult.flightTimeMs ?? undefined,
          jumpHeightCm: jumpResult.jumpHeightCm ?? undefined,
        },
        reliability,
        integrity: {
          multiPersonFrames: st.multiPersonFrames,
          discontinuityFrames: 0,
          status: reliability.tier === 'LOW' ? 'UNRELIABLE' : 'VERIFIED_SESSION',
        },
      });
      setSavedMsg(`Saved Vertical Jump (${jumpResult.jumpHeightCm} cm) for ${activeAthlete.displayName}.`);
    } else if (testType === 'sprint' && sprintResult?.reliable) {
      onSaveAssessment({
        id: `ASM-${Date.now()}`,
        athleteId: activeAthlete.id,
        testType: 'sprint',
        timestamp: new Date().toISOString(),
        inputMode: 'uploaded_video',
        language,
        rawMetrics: {
          sprintDistanceM: sprintResult.distanceM,
          sprintTimeSec: sprintResult.elapsedSec ?? undefined,
          avgSpeedMps: sprintResult.avgSpeedMps ?? undefined,
        },
        reliability,
        integrity: {
          multiPersonFrames: st.multiPersonFrames,
          discontinuityFrames: 0,
          status: reliability.tier === 'LOW' ? 'UNRELIABLE' : 'VERIFIED_SESSION',
        },
      });
      setSavedMsg(`Saved Sprint (${sprintResult.avgSpeedMps} m/s) for ${activeAthlete.displayName}.`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">
          Video Analysis — {testType === 'jump' ? 'Vertical Jump' : 'Short Sprint'}
        </h1>
        <p className="editorial-subtitle">{statusMsg}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={testType}
              onChange={(e) => {
                setTestType(e.target.value as 'jump' | 'sprint');
                setJumpResult(null);
                setSprintResult(null);
                setSavedMsg(null);
              }}
              aria-label="Video Assessment Type"
            >
              <option value="jump">Vertical Jump (h = gT²/8)</option>
              <option value="sprint">Short Sprint (Distance / Time)</option>
            </select>

            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={16} /> Select Video
              <input type="file" accept="video/*" onChange={handleFileChange} style={{ display: 'none' }} />
            </label>

            <button className="btn btn-primary" disabled={!videoUrl || analyzing} onClick={handleAnalyze}>
              <Play size={16} /> {analyzing ? 'Analyzing...' : 'Analyze Video'}
            </button>
          </div>
        </div>

        {testType === 'sprint' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="sprint-dist">Measured Course Distance (metres)</label>
                <input
                  id="sprint-dist"
                  type="number"
                  min={5}
                  max={100}
                  className="input"
                  value={distanceM}
                  onChange={(e) => setDistanceM(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="sprint-start">Start Line X ({Math.round(startX * 100)}%)</label>
                <input
                  id="sprint-start"
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={startX}
                  onChange={(e) => setStartX(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="sprint-finish">Finish Line X ({Math.round(finishX * 100)}%)</label>
                <input
                  id="sprint-finish"
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.01}
                  value={finishX}
                  onChange={(e) => setFinishX(Number(e.target.value))}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="muted" style={{ fontSize: '0.82rem' }}>
                Direction: <strong>{finishX > startX ? 'Left → Right' : 'Right → Left'}</strong> &middot; Camera must stay stationary so the runner crosses both lines.
              </span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  const prevStart = startX;
                  setStartX(finishX);
                  setFinishX(prevStart);
                }}
              >
                Swap Start / Finish Direction
              </button>
            </div>
          </div>
        )}

        {savedMsg && (
          <div className="alert alert-success" style={{ marginBottom: 12 }}>
            <CheckCircle2 size={18} />
            <span>{savedMsg}</span>
          </div>
        )}

        <div className="camera-layout">
          <LiveCameraViewport
            videoRef={videoRef}
            canvasRef={canvasRef}
            src={videoUrl ?? undefined}
            controls
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {testType === 'jump' && jumpResult && (
              <>
                <div className="metric-tile white">
                  <span className="metric-label">Estimated Jump Height</span>
                  <span className={`metric-value ${jumpResult.reliable ? 'green' : 'red'}`}>
                    {jumpResult.jumpHeightCm !== null ? `${jumpResult.jumpHeightCm} cm` : 'UNRELIABLE'}
                  </span>
                  <span className="muted">
                    Flight Time: {jumpResult.flightTimeMs ?? '—'} ms · Confidence: {jumpResult.confidenceLabel}
                  </span>
                </div>
                <div className="alert alert-warning">
                  <AlertTriangle size={18} />
                  <span>{jumpResult.warning}</span>
                </div>
                {jumpResult.reliable && (
                  <button className="btn btn-green" onClick={handleSave}>
                    <Save size={16} /> Save Jump Result
                  </button>
                )}
              </>
            )}

            {testType === 'sprint' && sprintResult && (
              <>
                <div className="metric-tile white">
                  <span className="metric-label">Average Sprint Speed</span>
                  <span className={`metric-value ${sprintResult.reliable ? 'coral' : 'red'}`}>
                    {sprintResult.avgSpeedMps !== null ? `${sprintResult.avgSpeedMps} m/s` : 'REJECTED'}
                  </span>
                  <span className="muted">
                    Time: {sprintResult.elapsedSec ?? '—'} s over {sprintResult.distanceM} m
                  </span>
                </div>
                {sprintResult.rejectionReason ? (
                  <div className="alert alert-error">
                    <AlertTriangle size={18} />
                    <span>{sprintResult.rejectionReason}</span>
                  </div>
                ) : (
                  <button className="btn btn-green" onClick={handleSave}>
                    <Save size={16} /> Save Sprint Result
                  </button>
                )}
              </>
            )}

            {!jumpResult && !sprintResult && (
              <StateBanner
                variant="empty"
                title="Ready for video analysis"
                message="Upload a short MP4/WebM clip and click Analyze Video to run real MediaPipe pose detection."
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
