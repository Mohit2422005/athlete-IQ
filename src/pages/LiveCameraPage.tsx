import { PoseLandmarker } from '@mediapipe/tasks-vision';
import {
  Camera,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Square,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CameraQualityIndicator } from '../components/camera/CameraQualityIndicator';
import { JointAngleDisplay } from '../components/camera/JointAngleDisplay';
import { LiveCameraViewport } from '../components/camera/LiveCameraViewport';
import { drawPoseOverlay } from '../components/camera/poseRenderer';
import { RepCounters } from '../components/camera/RepCounters';
import { StateBanner } from '../components/common/StateBanner';
import {
  CALIBRATION_CONFIG,
  CALIBRATION_PRESETS,
  CalibrationPresetId,
  ExerciseCalibrationProfile,
} from '../config/calibration';
import { I18N_MAP } from '../config/i18n';
import { evaluateCameraQuality } from '../engine/cameraQuality';
import { POSE_IDX } from '../engine/geometry';
import { computeAssessmentReliability } from '../engine/reliability';
import { SitupDetector } from '../engine/situpDetector';
import { SquatDetector } from '../engine/squatDetector';
import { mapCameraError, startWebcamStream } from '../services/cameraService';
import {
  createPoseLandmarker,
  detectPoseForVideo,
  disposePoseLandmarker,
} from '../services/mediaPipeService';
import { hasVoiceForLanguage, speakCoachingText } from '../services/voiceCoach';
import { AssessmentRecord, AthleteProfile, LanguageCode } from '../types/athlete';
import { CameraQualityReport, PoseLandmark, SquatDiagnostics } from '../types/pose';

interface LiveCameraPageProps {
  activeAthlete: AthleteProfile | null;
  language: LanguageCode;
  initialTest: 'squat' | 'situp';
  onSaveAssessment: (record: AssessmentRecord) => void;
}

export function LiveCameraPage({
  activeAthlete,
  language,
  initialTest,
  onSaveAssessment,
}: LiveCameraPageProps) {
  const [testType, setTestType] = useState<'squat' | 'situp'>(initialTest);
  const [presetId, setPresetId] = useState<CalibrationPresetId>('balanced');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [requireChallenge, setRequireChallenge] = useState(false);
  const [challengePassed, setChallengePassed] = useState(false);

  const [modelLoading, setModelLoading] = useState(false);
  const [modelProgress, setModelProgress] = useState(0);
  const [modelStatus, setModelStatus] = useState('Idle — click Start Live Camera or Upload Video');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);

  const [validReps, setValidReps] = useState(0);
  const [invalidReps, setInvalidReps] = useState(0);
  const [stateLabel, setStateLabel] = useState(
    initialTest === 'squat' ? 'WAITING_FOR_STANDING' : 'WAITING'
  );
  const [angleDeg, setAngleDeg] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState<string>('Ready');
  const [feedbackTone, setFeedbackTone] = useState<'info' | 'valid' | 'invalid'>('info');
  const [quality, setQuality] = useState<CameraQualityReport | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [debugOpen, setDebugOpen] = useState(import.meta.env.DEV);
  const [tunerOpen, setTunerOpen] = useState(false);
  const [customBottomDeg, setCustomBottomDeg] = useState<number | null>(null);
  const [customStandingDeg, setCustomStandingDeg] = useState<number | null>(null);
  const [customMinVis, setCustomMinVis] = useState<number | null>(null);
  const [squatDebug, setSquatDebug] = useState<SquatDiagnostics | null>(null);
  const [sessionMinAngle, setSessionMinAngle] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const stopCameraRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const landmarkerLastTsRef = useRef<number>(0);
  const eventFlashRef = useRef<{ event: 'none' | 'valid_rep' | 'invalid_rep'; atMs: number }>({
    event: 'none',
    atMs: 0,
  });

  const squatRef = useRef(new SquatDetector(CALIBRATION_PRESETS.balanced));
  const situpRef = useRef(new SitupDetector(CALIBRATION_PRESETS.balanced));
  const profileRef = useRef(CALIBRATION_PRESETS.balanced);
  const statsRef = useRef({
    totalFrames: 0,
    trackedFrames: 0,
    framingPassFrames: 0,
    visibilitySum: 0,
    multiPersonFrames: 0,
    discontinuityFrames: 0,
    lastTsMs: -1,
    lastVideoTime: -1,
    startedAtMs: 0,
  });

  const strings = I18N_MAP[language];
  const voiceAvailable = hasVoiceForLanguage(language);
  const activeProfile = useMemo<ExerciseCalibrationProfile>(() => {
    const base = CALIBRATION_PRESETS[presetId];
    const bottom = customBottomDeg ?? base.squat.bottomMaxAngleDeg;
    const standing = customStandingDeg ?? base.squat.standingMinAngleDeg;
    const vis = customMinVis ?? base.minLandmarkVisibility;
    return {
      ...base,
      minLandmarkVisibility: vis,
      squat: {
        ...base.squat,
        bottomMaxAngleDeg: bottom,
        ascendingExitAngleDeg: Math.min(standing - 6, bottom + 5),
        descendingStartAngleDeg: Math.max(bottom + 12, standing - 8),
        halfSquatTriggerMaxAngleDeg: Math.max(bottom + 6, Math.min(standing - 14, bottom + 20)),
        standingMinAngleDeg: standing,
      },
    };
  }, [presetId, customBottomDeg, customStandingDeg, customMinVis]);

  useEffect(() => {
    profileRef.current = activeProfile;
    squatRef.current.updateProfileLive(activeProfile);
    situpRef.current.setProfile(activeProfile);
  }, [activeProfile]);

  useEffect(() => {
    setTestType(initialTest);
  }, [initialTest]);

  useEffect(() => {
    if (!running) {
      setFeedbackText(strings.readyToStart);
    }
  }, [language, running, strings.readyToStart]);

  const stopSession = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopCameraRef.current?.();
    stopCameraRef.current = null;
    pausedRef.current = false;
    setPaused(false);
    setRunning(false);
  };

  useEffect(() => {
    return () => {
      stopSession();
      disposePoseLandmarker(landmarkerRef.current);
      landmarkerRef.current = null;
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
    };
  }, []);

  const ensureModel = async (): Promise<PoseLandmarker> => {
    if (landmarkerRef.current) return landmarkerRef.current;
    setModelLoading(true);
    try {
      const lm = await createPoseLandmarker((pct, label) => {
        setModelProgress(pct);
        setModelStatus(label);
      });
      landmarkerRef.current = lm;
      return lm;
    } finally {
      setModelLoading(false);
    }
  };

  const resetMetrics = () => {
    squatRef.current.reset();
    situpRef.current.reset();
    statsRef.current = {
      totalFrames: 0,
      trackedFrames: 0,
      framingPassFrames: 0,
      visibilitySum: 0,
      multiPersonFrames: 0,
      discontinuityFrames: 0,
      lastTsMs: -1,
      lastVideoTime: -1,
      startedAtMs: performance.now(),
    };
    setValidReps(0);
    setInvalidReps(0);
    setStateLabel(testType === 'squat' ? 'WAITING_FOR_STANDING' : 'WAITING');
    setAngleDeg(null);
    setSessionMinAngle(null);
    setSquatDebug(null);
    setChallengePassed(false);
    setSavedNotice(null);
    eventFlashRef.current = { event: 'none', atMs: 0 };
    setFeedbackTone('info');
    setFeedbackText(strings.framingOk);
  };

  const activeChallengeRef = useRef<'arms' | 'right_hand' | 'left_hand'>('arms');

  const runLoop = (landmarker: PoseLandmarker, challengeGate: boolean, isUploadedClip = false) => {
    let challengeDone = !challengeGate;
    const challengeChoices: ('arms' | 'right_hand' | 'left_hand')[] = [
      'arms',
      'right_hand',
      'left_hand',
    ];
    activeChallengeRef.current =
      challengeChoices[Math.floor(Math.random() * challengeChoices.length)];

    const tick = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;

      if (isUploadedClip && video.ended) {
        stopSession();
        return;
      }

      if (
        !pausedRef.current &&
        video.readyState >= 2 &&
        video.currentTime !== statsRef.current.lastVideoTime
      ) {
        statsRef.current.lastVideoTime = video.currentTime;
        const nowMs = Math.max(statsRef.current.lastTsMs + 1, performance.now());
        const detectTsMs = Math.max(landmarkerLastTsRef.current + 1, Math.round(nowMs));
        landmarkerLastTsRef.current = detectTsMs;

        if (
          statsRef.current.lastTsMs > 0 &&
          nowMs - statsRef.current.lastTsMs > CALIBRATION_CONFIG.integrity.maxTimestampJumpMs
        ) {
          statsRef.current.discontinuityFrames += 1;
        }
        statsRef.current.lastTsMs = nowMs;

        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 960;
          canvas.height = video.videoHeight || 540;
        }

        const result = detectPoseForVideo(landmarker, video, detectTsMs);
        const poses = (result.landmarks ?? []) as PoseLandmark[][];
        const q = evaluateCameraQuality(poses, profileRef.current);
        const aspectRatio =
          video.videoWidth > 0 && video.videoHeight > 0
            ? video.videoWidth / video.videoHeight
            : 16 / 9;

        const st = statsRef.current;
        st.totalFrames += 1;
        if (q.personDetected) {
          st.trackedFrames += 1;
          st.visibilitySum += q.avgVisibility;
        }
        if (q.multiplePeople) st.multiPersonFrames += 1;
        if (q.isAcceptable) st.framingPassFrames += 1;

        const primaryPose = poses[0] ?? null;

        if (!challengeDone && primaryPose && q.personDetected) {
          const lw = primaryPose[POSE_IDX.LEFT_WRIST];
          const rw = primaryPose[POSE_IDX.RIGHT_WRIST];
          const ls = primaryPose[POSE_IDX.LEFT_SHOULDER];
          const rs = primaryPose[POSE_IDX.RIGHT_SHOULDER];
          const mode = activeChallengeRef.current;
          const passed =
            mode === 'arms'
              ? Boolean(lw && rw && ls && rs && lw.y < ls.y && rw.y < rs.y)
              : mode === 'right_hand'
                ? Boolean(rw && rs && rw.y < rs.y)
                : Boolean(lw && ls && lw.y < ls.y);

          if (passed) {
            challengeDone = true;
            setChallengePassed(true);
            setFeedbackTone('valid');
            setFeedbackText(strings.challengePassed);
            speakCoachingText(strings.challengePassed, language, voiceEnabled);
          } else {
            const promptText =
              mode === 'arms'
                ? strings.challengeRaiseArms
                : mode === 'right_hand'
                  ? strings.challengeRaiseRightHand
                  : strings.challengeRaiseLeftHand;
            setFeedbackTone('info');
            setFeedbackText(promptText);
          }
        }

        let currentAngle: number | null = null;
        let jointIdx: number | undefined;

        if (challengeDone) {
          if (testType === 'squat') {
            const step = squatRef.current.step(primaryPose, nowMs, q.isAcceptable, aspectRatio);
            currentAngle = step.kneeAngleDeg;
            jointIdx = step.activeSide === 'right' ? POSE_IDX.RIGHT_KNEE : POSE_IDX.LEFT_KNEE;

            if (step.event !== 'none' || st.totalFrames % 5 === 0) {
              setValidReps(step.validReps);
              setInvalidReps(step.invalidReps);
              setStateLabel(step.state);
              setAngleDeg(step.kneeAngleDeg);
              if (step.kneeAngleDeg !== null && step.state !== 'WAITING_FOR_STANDING') {
                setSessionMinAngle((prev) =>
                  prev === null ? step.kneeAngleDeg : Math.min(prev, step.kneeAngleDeg!)
                );
              }
              setQuality(q);
              if (step.diagnostics) {
                setSquatDebug(step.diagnostics);
              }
            }

            if (step.feedbackKey && step.feedbackKey in strings) {
              const msg = strings[step.feedbackKey as keyof typeof strings];
              setFeedbackText(msg);
              setFeedbackTone(
                step.event === 'valid_rep'
                  ? 'valid'
                  : step.event === 'invalid_rep'
                    ? 'invalid'
                    : 'info'
              );
              if (step.event !== 'none') {
                eventFlashRef.current = { event: step.event, atMs: nowMs };
                speakCoachingText(msg, language, voiceEnabled);
              }
            } else if (!q.isAcceptable && st.totalFrames % 12 === 0) {
              const gKey =
                q.guidanceKey === 'no_person'
                  ? 'noPerson'
                  : q.guidanceKey === 'multiple_people'
                    ? 'multiplePeople'
                    : q.guidanceKey === 'move_back'
                      ? 'moveBack'
                      : 'lowVisibility';
              setFeedbackTone('info');
              setFeedbackText(strings[gKey]);
            }
          } else {
            const step = situpRef.current.step(primaryPose, nowMs, q.isAcceptable, aspectRatio);
            currentAngle = step.hipAngleDeg;
            jointIdx = step.activeSide === 'right' ? POSE_IDX.RIGHT_HIP : POSE_IDX.LEFT_HIP;

            if (step.event !== 'none' || st.totalFrames % 5 === 0) {
              setValidReps(step.validReps);
              setInvalidReps(step.invalidReps);
              setStateLabel(step.state);
              setAngleDeg(step.hipAngleDeg);
              setQuality(q);
            }

            if (step.feedbackKey && step.feedbackKey in strings) {
              const msg = strings[step.feedbackKey as keyof typeof strings];
              setFeedbackText(msg);
              setFeedbackTone(
                step.event === 'valid_rep'
                  ? 'valid'
                  : step.event === 'invalid_rep'
                    ? 'invalid'
                    : 'info'
              );
              if (step.event !== 'none') {
                eventFlashRef.current = { event: step.event, atMs: nowMs };
                speakCoachingText(msg, language, voiceEnabled);
              }
            }
          }
        } else if (st.totalFrames % 6 === 0) {
          setQuality(q);
        }

        const targetAngle =
          testType === 'squat'
            ? profileRef.current.squat.bottomMaxAngleDeg
            : profileRef.current.situp.topMaxAngleDeg;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawPoseOverlay(ctx, canvas.width, canvas.height, primaryPose, {
            isFramingOk: q.isAcceptable,
            angleLabel: currentAngle !== null ? `${currentAngle}°` : null,
            angleJointIdx: jointIdx,
            atTargetDepth: currentAngle !== null && currentAngle <= targetAngle,
            pulsePhaseMs: nowMs,
            feedbackEvent: eventFlashRef.current.event,
            feedbackFlashAgeMs: nowMs - eventFlashRef.current.atMs,
          });
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handleStartWebcam = async () => {
    setErrorMsg(null);
    stopSession();
    resetMetrics();
    if (uploadedVideoUrl) {
      URL.revokeObjectURL(uploadedVideoUrl);
      setUploadedVideoUrl(null);
    }

    let landmarker: PoseLandmarker;
    try {
      landmarker = await ensureModel();
    } catch {
      setErrorMsg(strings.modelLoadFailed);
      return;
    }

    try {
      if (!videoRef.current) return;
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
      const cam = await startWebcamStream(videoRef.current, 'user');
      stopCameraRef.current = cam.stop;
      setRunning(true);
      runLoop(landmarker, requireChallenge);
    } catch (err) {
      const mapped = mapCameraError(err, language);
      setErrorMsg(mapped.message);
      stopSession();
    }
  };

  const handleTogglePause = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
    if (videoRef.current && uploadedVideoUrl) {
      if (next) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(() => undefined);
      }
    }
  };

  const handleUploadVideo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    stopSession();
    resetMetrics();
    try {
      const landmarker = await ensureModel();
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
      const url = URL.createObjectURL(file);
      setUploadedVideoUrl(url);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.src = url;
        videoRef.current.loop = false;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
        videoRef.current.currentTime = 0;
        await videoRef.current.play();
        setRunning(true);
        runLoop(landmarker, false, true);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? `Unable to play/analyze uploaded video: ${err.message}`
          : strings.modelLoadFailed
      );
    }
    e.target.value = '';
  };

  const handleSave = () => {
    if (!activeAthlete) {
      setErrorMsg('Please register or select an active athlete first.');
      return;
    }
    const st = statsRef.current;
    const reliability = computeAssessmentReliability({
      totalFrames: st.totalFrames,
      trackedFrames: st.trackedFrames,
      framingPassFrames: st.framingPassFrames,
      visibilitySum: st.visibilitySum,
      multiPersonFrames: st.multiPersonFrames,
      discontinuityFrames: st.discontinuityFrames,
    });

    const durationSec = Math.max(1, Math.round((performance.now() - st.startedAtMs) / 1000));
    const summary =
      testType === 'squat' ? squatRef.current.getSummary() : situpRef.current.getSummary();

    const record: AssessmentRecord = {
      id: `ASM-${Date.now()}`,
      athleteId: activeAthlete.id,
      testType,
      timestamp: new Date().toISOString(),
      inputMode: uploadedVideoUrl ? 'uploaded_video' : 'live_webcam',
      language,
      rawMetrics:
        testType === 'squat'
          ? {
              validReps: summary.validReps,
              invalidReps: summary.invalidReps,
              minKneeAngleDeg: (summary as ReturnType<SquatDetector['getSummary']>).minKneeAngleDeg,
              durationSec,
            }
          : {
              validReps: summary.validReps,
              invalidReps: summary.invalidReps,
              minHipAngleDeg: (summary as ReturnType<SitupDetector['getSummary']>).minHipAngleDeg,
              durationSec,
            },
      reliability,
      integrity: {
        challengePrompt: requireChallenge ? strings.challengeRaiseArms : undefined,
        challengePassed: requireChallenge ? challengePassed : undefined,
        multiPersonFrames: st.multiPersonFrames,
        discontinuityFrames: st.discontinuityFrames,
        status:
          reliability.tier === 'LOW'
            ? 'UNRELIABLE'
            : st.multiPersonFrames > 3 || st.discontinuityFrames > 2
              ? 'FLAGGED'
              : 'VERIFIED_SESSION',
      },
    };

    onSaveAssessment(record);
    setSavedNotice(
      `Saved ${testType.toUpperCase()} assessment (${summary.validReps} valid, ${summary.invalidReps} invalid) for ${activeAthlete.displayName}.`
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 className="editorial-h1">
          Live AI Camera — {testType === 'squat' ? 'Squat' : 'Sit-up'} Assessment
        </h1>
        <p className="editorial-subtitle">
          {testType === 'squat'
            ? 'Side or 45° view recommended. Full-depth squats are counted; half squats and incomplete returns are rejected.'
            : 'Side view required. Counts complete torso lifts and returns; partial curls are rejected.'}
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={testType}
              onChange={(e) => {
                stopSession();
                setTestType(e.target.value as 'squat' | 'situp');
                resetMetrics();
              }}
              aria-label="Exercise Type"
            >
              <option value="squat">Squat Assessment</option>
              <option value="situp">Sit-up Assessment</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={presetId}
              onChange={(e) => {
                setPresetId(e.target.value as CalibrationPresetId);
                setCustomBottomDeg(null);
                setCustomStandingDeg(null);
                setCustomMinVis(null);
                resetMetrics();
              }}
              aria-label="Calibration Preset"
            >
              {(Object.keys(CALIBRATION_PRESETS) as CalibrationPresetId[]).map((id) => (
                <option key={id} value={id}>
                  Calibration: {CALIBRATION_PRESETS[id].label}
                </option>
              ))}
            </select>

            <button className="btn btn-primary" onClick={handleStartWebcam}>
              <Camera size={16} /> Start Live Camera
            </button>

            {running && (
              <>
                <button className="btn" onClick={handleTogglePause}>
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                  {paused ? 'Resume' : 'Pause'}
                </button>
                <button className="btn btn-danger" onClick={stopSession}>
                  <Square size={16} /> Stop
                </button>
              </>
            )}

            <label className="btn" style={{ cursor: 'pointer' }}>
              <Upload size={16} /> Upload Video
              <input
                type="file"
                accept="video/*"
                onChange={handleUploadVideo}
                style={{ display: 'none' }}
              />
            </label>

            <button className="btn" onClick={resetMetrics}>
              <RotateCcw size={16} /> Reset
            </button>

            {testType === 'squat' && (
              <button
                type="button"
                className={`btn ${tunerOpen ? 'btn-primary' : ''}`}
                onClick={() => setTunerOpen((v) => !v)}
              >
                <SlidersHorizontal size={16} /> Tune Angles
              </button>
            )}
          </div>

          <button
            className="btn btn-green"
            onClick={handleSave}
            disabled={validReps + invalidReps === 0}
          >
            <Save size={16} /> Save Result
          </button>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 14, fontSize: '0.86rem' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
            />
            <Volume2 size={15} /> Voice Coach ({strings.langName})
            {!voiceAvailable && <span className="badge badge-amber">Text fallback active</span>}
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={requireChallenge}
              onChange={(e) => setRequireChallenge(e.target.checked)}
            />
            Pre-test live movement challenge
          </label>
          <span className="muted">
            Model: {modelStatus} ({modelProgress}%) &middot; {activeProfile.description}
          </span>
        </div>

        {tunerOpen && testType === 'squat' && (
          <div className="card-muted" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <div>
                <strong style={{ fontSize: '0.92rem' }}>Live Squat Angle Tuner &amp; Telemetry</strong>
                <div className="muted" style={{ fontSize: '0.8rem' }}>
                  Front/diagonal laptop webcams often read 100°–118° at full squat depth instead of 90°. Adjust below while testing live.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setCustomBottomDeg(null);
                  setCustomStandingDeg(null);
                  setCustomMinVis(null);
                }}
              >
                Reset to {CALIBRATION_PRESETS[presetId].label}
              </button>
            </div>

            <div className="form-grid" style={{ marginBottom: 10 }}>
              <div className="field">
                <label htmlFor="tune-bottom">
                  Target Bottom Max Knee Angle: <strong>&le; {activeProfile.squat.bottomMaxAngleDeg}&deg;</strong>
                </label>
                <input
                  id="tune-bottom"
                  type="range"
                  min={85}
                  max={128}
                  step={1}
                  value={activeProfile.squat.bottomMaxAngleDeg}
                  onChange={(e) => setCustomBottomDeg(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="tune-standing">
                  Standing Return Min Angle: <strong>&ge; {activeProfile.squat.standingMinAngleDeg}&deg;</strong>
                </label>
                <input
                  id="tune-standing"
                  type="range"
                  min={140}
                  max={172}
                  step={1}
                  value={activeProfile.squat.standingMinAngleDeg}
                  onChange={(e) => setCustomStandingDeg(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <label htmlFor="tune-vis">
                  Min Joint Visibility: <strong>{Math.round(activeProfile.minLandmarkVisibility * 100)}%</strong>
                </label>
                <input
                  id="tune-vis"
                  type="range"
                  min={0.25}
                  max={0.65}
                  step={0.02}
                  value={activeProfile.minLandmarkVisibility}
                  onChange={(e) => setCustomMinVis(Number(e.target.value))}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                gap: 14,
                flexWrap: 'wrap',
                fontSize: '0.8rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-primary)',
              }}
            >
              <span>State: {squatDebug?.state ?? stateLabel}</span>
              <span>Side: {squatDebug?.activeSide ?? '—'}</span>
              <span>Baseline: {squatDebug?.baselineAngleDeg ?? '—'}&deg;</span>
              <span>Live Filtered: {squatDebug?.filteredKneeAngleDeg ?? '—'}&deg;</span>
              <span>Session Lowest: {sessionMinAngle ?? '—'}&deg;</span>
              <span>Joint Vis: {Math.round((squatDebug?.landmarkVisibility ?? 0) * 100)}%</span>
              <span>Transition: {squatDebug?.lastTransition ?? 'INIT -> WAITING_FOR_STANDING'}</span>
            </div>
          </div>
        )}

        {modelLoading && (
          <div style={{ marginBottom: 12 }}>
            <StateBanner
              variant="loading"
              title="Loading local MediaPipe Pose model"
              message={`${modelStatus} (${modelProgress}%)`}
            />
          </div>
        )}

        {errorMsg && (
          <div style={{ marginBottom: 12 }}>
            <StateBanner variant="error" title="Camera or Model Error" message={errorMsg} />
          </div>
        )}

        {savedNotice && (
          <div className="alert alert-success" style={{ marginBottom: 12 }}>
            <CheckCircle2 size={18} />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="camera-layout">
          <LiveCameraViewport
            videoRef={videoRef}
            canvasRef={canvasRef}
            controls={Boolean(uploadedVideoUrl)}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <RepCounters validReps={validReps} invalidReps={invalidReps} />

            <JointAngleDisplay
              label={testType === 'squat' ? 'Live Knee Angle' : 'Live Hip Angle'}
              angleDeg={angleDeg}
              stateLabel={paused ? 'PAUSED' : stateLabel}
              standingMinDeg={
                testType === 'squat'
                  ? activeProfile.squat.standingMinAngleDeg
                  : activeProfile.situp.lyingMinAngleDeg
              }
              targetBottomDeg={
                testType === 'squat'
                  ? activeProfile.squat.bottomMaxAngleDeg
                  : activeProfile.situp.topMaxAngleDeg
              }
            />

            <div
              className={`alert ${
                feedbackTone === 'valid'
                  ? 'alert-success'
                  : feedbackTone === 'invalid'
                    ? 'alert-error'
                    : 'alert-info'
              }`}
              role="status"
            >
              {feedbackTone === 'valid' ? (
                <CheckCircle2 size={18} />
              ) : feedbackTone === 'invalid' ? (
                <XCircle size={18} />
              ) : (
                <Play size={18} />
              )}
              <strong>{feedbackText}</strong>
            </div>

            <CameraQualityIndicator quality={quality} />

            {import.meta.env.DEV && testType === 'squat' && (
              <div className="metric-tile" style={{ fontSize: '0.78rem', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: '0.8rem' }}>DEV Squat Diagnostics</strong>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ minHeight: 26, padding: '2px 8px', fontSize: '0.74rem' }}
                    onClick={() => setDebugOpen((o) => !o)}
                  >
                    {debugOpen ? 'Hide' : 'Show'}
                  </button>
                </div>
                {debugOpen && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '4px 10px',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    <span>Side: {squatDebug?.activeSide ?? '—'}</span>
                    <span>State: {squatDebug?.state ?? stateLabel}</span>
                    <span>Raw Angle: {squatDebug?.rawKneeAngleDeg ?? '—'}°</span>
                    <span>Filtered Angle: {squatDebug?.filteredKneeAngleDeg ?? '—'}°</span>
                    <span>Baseline Angle: {squatDebug?.baselineAngleDeg ?? '—'}°</span>
                    <span>Visibility: {squatDebug?.landmarkVisibility ?? 0}</span>
                    <span>Attempt Started: {String(squatDebug?.attemptStarted ?? false)}</span>
                    <span>Depth Reached: {String(squatDebug?.depthReached ?? false)}</span>
                    <span>Valid / Invalid: {squatDebug?.validReps ?? validReps} / {squatDebug?.invalidReps ?? invalidReps}</span>
                    <span style={{ gridColumn: '1 / -1', wordBreak: 'break-word' }}>
                      Last Transition: {squatDebug?.lastTransition ?? 'INIT -> WAITING_FOR_STANDING'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
