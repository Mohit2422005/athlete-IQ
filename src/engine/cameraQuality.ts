import {
  CALIBRATION_CONFIG,
  ExerciseCalibrationProfile,
} from '../config/calibration';
import { CameraQualityReport, PoseLandmark } from '../types/pose';
import { getVisibility, POSE_IDX, selectBestSide, selectVisibleSquatSide } from './geometry';

export function evaluateCameraQuality(
  allPoses: PoseLandmark[][],
  profile: ExerciseCalibrationProfile = CALIBRATION_CONFIG
): CameraQualityReport {
  const personCount = allPoses.length;
  if (personCount === 0 || !allPoses[0] || allPoses[0].length < 29) {
    return {
      personDetected: false,
      multiplePeople: false,
      personCount,
      fullBodyVisible: false,
      requiredLandmarksVisible: false,
      avgVisibility: 0,
      isAcceptable: false,
      guidanceKey: 'no_person',
    };
  }

  if (personCount > 1) {
    return {
      personDetected: true,
      multiplePeople: true,
      personCount,
      fullBodyVisible: false,
      requiredLandmarksVisible: false,
      avgVisibility: 0,
      isAcceptable: false,
      guidanceKey: 'multiple_people',
    };
  }

  const lm = allPoses[0];
  const bestSide = selectBestSide(
    lm,
    profile.minLandmarkVisibility,
    null,
    profile.sideSwitchHysteresis
  );
  const legVisible = selectVisibleSquatSide(
    lm,
    profile.minLandmarkVisibility,
    null,
    profile.sideSwitchHysteresis
  );
  const requiredLandmarksVisible = bestSide !== null && legVisible !== null;
  const avgVisibility = legVisible ? legVisible.avgVisibility : bestSide ? bestSide.avgVisibility : 0;

  const noseY = lm[POSE_IDX.NOSE]?.y ?? 0.5;
  const bestAnkle =
    bestSide?.side === 'right'
      ? lm[POSE_IDX.RIGHT_ANKLE]
      : lm[POSE_IDX.LEFT_ANKLE];
  const ankleY = bestAnkle?.y ?? Math.min(lm[POSE_IDX.LEFT_ANKLE]?.y ?? 0.5, lm[POSE_IDX.RIGHT_ANKLE]?.y ?? 0.5);

  const { minY, maxY } = profile.frameBounds;
  const fullBodyVisible =
    noseY >= minY &&
    ankleY <= maxY &&
    getVisibility(lm[POSE_IDX.LEFT_ANKLE]) + getVisibility(lm[POSE_IDX.RIGHT_ANKLE]) > 0.35;

  if (!fullBodyVisible) {
    return {
      personDetected: true,
      multiplePeople: false,
      personCount: 1,
      fullBodyVisible: false,
      requiredLandmarksVisible,
      avgVisibility,
      isAcceptable: false,
      guidanceKey: 'move_back',
    };
  }

  if (!requiredLandmarksVisible) {
    return {
      personDetected: true,
      multiplePeople: false,
      personCount: 1,
      fullBodyVisible: true,
      requiredLandmarksVisible: false,
      avgVisibility,
      isAcceptable: false,
      guidanceKey: 'low_visibility',
    };
  }

  return {
    personDetected: true,
    multiplePeople: false,
    personCount: 1,
    fullBodyVisible: true,
    requiredLandmarksVisible: true,
    avgVisibility,
    isAcceptable: true,
    guidanceKey: 'ok',
  };
}
