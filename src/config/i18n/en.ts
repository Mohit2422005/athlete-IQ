export interface CoachingStrings {
  langName: string;
  speechLocale: string;
  goodRep: string;
  squatDeeper: string;
  standUpFully: string;
  liftTorsoHigher: string;
  returnToMat: string;
  noPerson: string;
  multiplePeople: string;
  moveBack: string;
  lowVisibility: string;
  framingOk: string;
  trackingLost: string;
  cameraDenied: string;
  cameraUnavailable: string;
  modelLoadFailed: string;
  readyToStart: string;
  challengeRaiseArms: string;
  challengeRaiseRightHand: string;
  challengeRaiseLeftHand: string;
  challengePassed: string;
}

export const EN_STRINGS: CoachingStrings = {
  langName: 'English',
  speechLocale: 'en-IN',
  goodRep: 'Good repetition',
  squatDeeper: 'Squat deeper',
  standUpFully: 'Stand up fully',
  liftTorsoHigher: 'Lift torso higher',
  returnToMat: 'Lower back fully to start',
  noPerson: 'Step into the camera view',
  multiplePeople: 'Only one athlete should be in frame',
  moveBack: 'Step back so full body is visible',
  lowVisibility: 'Improve lighting or face side-on clearly',
  framingOk: 'Camera framing looks good',
  trackingLost: 'Tracking lost — hold steady in frame',
  cameraDenied: 'Camera permission was denied. Please allow camera access in browser settings.',
  cameraUnavailable: 'No working camera was found on this device.',
  modelLoadFailed: 'Failed to load local pose detection model.',
  readyToStart: 'Ready — position your camera and start when ready',
  challengeRaiseArms: 'Quick check: raise both wrists above your shoulders',
  challengeRaiseRightHand: 'Quick check: raise your right wrist above your shoulder',
  challengeRaiseLeftHand: 'Quick check: raise your left wrist above your shoulder',
  challengePassed: 'Live check passed',
};
