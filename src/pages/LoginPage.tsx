import { Camera, Lock, Shield, UserCheck, UserPlus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { FormEvent, useState } from 'react';
import { RBAC_SECURITY_DISCLAIMER } from '../auth/rbac';
import { Hero3DStage } from '../components/hero/Hero3DStage';
import {
  ScrollIndicator,
  StaggerContainer,
  StaggerItem,
} from '../components/motion/MotionPrimitives';
import {
  AgeCategory,
  AthleteProfile,
  CoachProfile,
  CoachRole,
} from '../types/athlete';

interface LoginPageProps {
  demoAthletes: AthleteProfile[];
  demoCoaches: CoachProfile[];
  onDemoAthleteLogin: (athlete: AthleteProfile) => void;
  onDemoCoachLogin: (coach: CoachProfile) => void;
  onRegisterNewAthlete: (athlete: AthleteProfile) => void;
  onRegisterNewCoach: (coach: CoachProfile) => void;
}

export function LoginPage({
  demoAthletes,
  demoCoaches,
  onDemoAthleteLogin,
  onDemoCoachLogin,
  onRegisterNewAthlete,
  onRegisterNewCoach,
}: LoginPageProps) {
  const reduced = useReducedMotion();
  const [activeForm, setActiveForm] = useState<'none' | 'athlete' | 'coach'>('none');
  const [error, setError] = useState<string | null>(null);

  // New Athlete form state
  const [athleteId, setAthleteId] = useState(
    () => `ATH-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [displayName, setDisplayName] = useState('');
  const [ageCategory, setAgeCategory] = useState<AgeCategory>('U16');
  const [district, setDistrict] = useState('');
  const [schoolOrCollege, setSchoolOrCollege] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [guardianConsentGiven, setGuardianConsentGiven] = useState(false);

  // New Coach form state
  const [coachId, setCoachId] = useState(
    () => `COA-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [coachName, setCoachName] = useState('');
  const [coachRole, setCoachRole] = useState<CoachRole>('COACH');
  const [coachDistrict, setCoachDistrict] = useState('');
  const [coachOrg, setCoachOrg] = useState('');
  const [sportSpecialty, setSportSpecialty] = useState('Athletics & Multi-Sport');
  const [privacyPledge, setPrivacyPledge] = useState(false);

  const isUnder18 = ageCategory !== 'OPEN';

  const scrollToRoles = () => {
    document.getElementById('role-selection')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAthleteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!athleteId.trim() || !displayName.trim() || !district.trim() || !schoolOrCollege.trim()) {
      setError('Please fill in all required athlete fields.');
      return;
    }
    if (!consentGiven) {
      setError('Athlete consent for on-device camera assessment is required.');
      return;
    }
    if (isUnder18 && !guardianConsentGiven) {
      setError('Parent / guardian consent is required for athletes under 18 (U14, U16, U19).');
      return;
    }
    setError(null);
    const now = new Date().toISOString();
    onRegisterNewAthlete({
      id: athleteId.trim(),
      displayName: displayName.trim(),
      ageCategory,
      district: district.trim(),
      schoolOrCollege: schoolOrCollege.trim(),
      consentGiven: true,
      guardianConsentGiven: isUnder18 ? true : undefined,
      consentTimestamp: now,
      isPublicPassport: false,
      sharedWithCoaches: false,
      isDemo: false,
      createdAt: now,
    });
  };

  const handleCoachSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !coachId.trim() ||
      !coachName.trim() ||
      !coachDistrict.trim() ||
      !coachOrg.trim() ||
      !sportSpecialty.trim()
    ) {
      setError('Please fill in all required coach registration fields.');
      return;
    }
    if (!privacyPledge) {
      setError('Please confirm the athlete privacy & minor-safeguarding pledge.');
      return;
    }
    setError(null);
    onRegisterNewCoach({
      id: coachId.trim(),
      displayName: coachName.trim(),
      role: coachRole,
      district: coachDistrict.trim(),
      organization: coachOrg.trim(),
      sportSpecialty: sportSpecialty.trim(),
      privacyPledgeAccepted: true,
      isDemo: false,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-main)', padding: '24px 20px' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 22 }}>
        {/* Header / Brand */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div className="brand" style={{ padding: 0 }}>
            <div className="brand-mark">IQ</div>
            <div>
              <div className="brand-title">ATHLETE IQ</div>
              <div className="brand-sub">AI-Powered Grassroots Sports Talent Platform</div>
            </div>
          </div>
          <span className="badge badge-amber">
            <Lock size={12} /> Local Demo Login (Hackathon Prototype)
          </span>
        </div>

        {/* Immersive 3D Editorial Hero */}
        <section className="card hero-editorial">
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
            <div>
              <span className="badge badge-coral" style={{ marginBottom: 10 }}>
                GRASSROOTS SPORTS TECHNOLOGY
              </span>
              <h1 className="editorial-h1">
                YOUR TALENT DESERVES TO BE DISCOVERED.
              </h1>
              <p className="editorial-subtitle">
                AI-powered grassroots sports talent identification using real-time MediaPipe camera biomechanics — empowering rural athletes without coaches or lab facilities, and connecting opted-in players with scouts.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <motion.button
                  type="button"
                  className="btn btn-primary"
                  whileHover={reduced ? undefined : { y: -1, scale: 1.01 }}
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                  onClick={() => {
                    if (demoAthletes[0]) {
                      onDemoAthleteLogin(demoAthletes[0]);
                    } else {
                      setActiveForm('athlete');
                      scrollToRoles();
                    }
                  }}
                >
                  <Camera size={17} /> Start My Assessment
                </motion.button>
                <motion.button
                  type="button"
                  className="btn"
                  whileHover={reduced ? undefined : { y: -1 }}
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                  onClick={() => {
                    setActiveForm('coach');
                    scrollToRoles();
                  }}
                >
                  <Shield size={16} /> I&apos;m a Coach / Scout
                </motion.button>
              </div>

              <ScrollIndicator label="Choose Athlete or Coach Login" targetId="role-selection" />
            </div>
          </div>

          <Hero3DStage
            badgeText="3D ATHLETICS ENGINE"
            statusText="LOCAL AI READY"
            telemetryChips={['33 Landmarks', 'Squat · Sit-up · Jump · Sprint', 'Offline-First']}
          />
        </section>

        <div className="alert alert-warning">
          <Lock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{RBAC_SECURITY_DISCLAIMER}</span>
        </div>

        {/* Two Distinct Role Cards */}
        <StaggerContainer className="grid-2">
          {/* Athlete Role Card */}
          <StaggerItem>
            <div
              id="role-selection"
              className="card"
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
                borderColor: 'rgba(241, 90, 54, 0.35)',
              }}
            >
              <div>
                <div className="card-header">
                  <h2 className="card-title" style={{ fontSize: '1.2rem' }}>
                    Enter as Athlete (Primary User)
                  </h2>
                  <span className="badge badge-coral">/athlete/*</span>
                </div>
                <p className="muted" style={{ marginTop: 0 }}>
                  Record live camera AI fitness tests, receive form feedback, build your private Growth Passport, and follow a personalized 7-day training plan.
                </p>
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <li>Live Squat &amp; Sit-up AI Camera + Jump &amp; Sprint analysis</li>
                  <li>Personal Scorecard, Sport Matches, Training Roadmap &amp; Progress</li>
                  <li>Full control over profile privacy &amp; coach sharing</li>
                </ul>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {demoAthletes.slice(0, 2).map((ath) => (
                  <button
                    key={ath.id}
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onDemoAthleteLogin(ath)}
                  >
                    <Camera size={16} /> Demo Login: {ath.displayName} ({ath.ageCategory})
                  </button>
                ))}
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setError(null);
                    setActiveForm(activeForm === 'athlete' ? 'none' : 'athlete');
                  }}
                >
                  <UserPlus size={16} /> Register as New Athlete
                </button>
              </div>
            </div>
          </StaggerItem>

          {/* Coach Role Card */}
          <StaggerItem>
            <div
              className="card"
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div className="card-header">
                  <h2 className="card-title" style={{ fontSize: '1.2rem' }}>
                    Enter as Coach / Scout (Secondary User)
                  </h2>
                  <span className="badge badge-green">/coach/*</span>
                </div>
                <p className="muted" style={{ marginTop: 0 }}>
                  Discover athletes who voluntarily opted in to coach sharing, filter by district and age group, compare profiles, shortlist, and send trial invitations.
                </p>
                <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <li>Restricted to voluntarily shared athlete profiles only</li>
                  <li>Cannot view private athletes, contact info, or raw videos</li>
                  <li>Cannot access Athlete live camera or self-assessment tools</li>
                </ul>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {demoCoaches.slice(0, 1).map((coach) => (
                  <button
                    key={coach.id}
                    type="button"
                    className="btn btn-green"
                    onClick={() => onDemoCoachLogin(coach)}
                  >
                    <UserCheck size={16} /> Demo Login: {coach.displayName}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setError(null);
                    setActiveForm(activeForm === 'coach' ? 'none' : 'coach');
                  }}
                >
                  <Shield size={16} /> Register New Coach Profile
                </button>
              </div>
            </div>
          </StaggerItem>
        </StaggerContainer>

        {/* Inline Registration Forms when selected */}
        {activeForm === 'athlete' && (
          <form className="card" onSubmit={handleAthleteSubmit}>
            <div className="card-header">
              <h3 className="card-title">Register New Athlete Account</h3>
              <span className="badge badge-green">Private by Default</span>
            </div>
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 14 }} role="alert">
                <span>{error}</span>
              </div>
            )}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="login-ath-id">Athlete ID</label>
                <input
                  id="login-ath-id"
                  className="input"
                  value={athleteId}
                  onChange={(e) => setAthleteId(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-ath-name">Display Name</label>
                <input
                  id="login-ath-name"
                  className="input"
                  placeholder="e.g., Arjun K."
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-ath-age">Age Category</label>
                <select
                  id="login-ath-age"
                  className="select"
                  value={ageCategory}
                  onChange={(e) => setAgeCategory(e.target.value as AgeCategory)}
                >
                  <option value="U14">U14 (Under 14)</option>
                  <option value="U16">U16 (Under 16)</option>
                  <option value="U19">U19 (Under 19)</option>
                  <option value="OPEN">OPEN (19+)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="login-ath-district">District</label>
                <input
                  id="login-ath-district"
                  className="input"
                  placeholder="e.g., Thanjavur"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-ath-school">School / College</label>
                <input
                  id="login-ath-school"
                  className="input"
                  placeholder="e.g., Govt. High School"
                  value={schoolOrCollege}
                  onChange={(e) => setSchoolOrCollege(e.target.value)}
                  required
                />
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => setConsentGiven(e.target.checked)}
                />
                Athlete consent for on-device pose analysis (no raw video saved).
              </label>
              {isUnder18 && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={guardianConsentGiven}
                    onChange={(e) => setGuardianConsentGiven(e.target.checked)}
                  />
                  Parent / Guardian consent (Required for under-18 athletes).
                </label>
              )}
            </div>
            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn-primary">
                <UserPlus size={16} /> Create Athlete &amp; Enter Dashboard
              </button>
            </div>
          </form>
        )}

        {activeForm === 'coach' && (
          <form className="card" onSubmit={handleCoachSubmit}>
            <div className="card-header">
              <h3 className="card-title">Register New Coach / Scout Account</h3>
              <span className="badge badge-green">Coach-Only Session</span>
            </div>
            {error && (
              <div className="alert alert-error" style={{ marginBottom: 14 }} role="alert">
                <span>{error}</span>
              </div>
            )}
            <div className="form-grid">
              <div className="field">
                <label htmlFor="login-coa-id">Coach ID</label>
                <input
                  id="login-coa-id"
                  className="input"
                  value={coachId}
                  onChange={(e) => setCoachId(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-coa-name">Name / Display Name</label>
                <input
                  id="login-coa-name"
                  className="input"
                  placeholder="e.g., Coach Meera R."
                  value={coachName}
                  onChange={(e) => setCoachName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-coa-role">Role</label>
                <select
                  id="login-coa-role"
                  className="select"
                  value={coachRole}
                  onChange={(e) => setCoachRole(e.target.value as CoachRole)}
                >
                  <option value="COACH">Coach / Trainer</option>
                  <option value="SCOUT">District / State Talent Scout</option>
                  <option value="PE_TEACHER">School PE Teacher</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="login-coa-district">District</label>
                <input
                  id="login-coa-district"
                  className="input"
                  placeholder="e.g., Salem"
                  value={coachDistrict}
                  onChange={(e) => setCoachDistrict(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-coa-org">Organization / Academy</label>
                <input
                  id="login-coa-org"
                  className="input"
                  placeholder="e.g., District Sports Academy"
                  value={coachOrg}
                  onChange={(e) => setCoachOrg(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-coa-sport">Sport Specialty</label>
                <input
                  id="login-coa-sport"
                  className="input"
                  value={sportSpecialty}
                  onChange={(e) => setSportSpecialty(e.target.value)}
                  required
                />
              </div>
            </div>
            <div style={{ marginTop: 14 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={privacyPledge}
                  onChange={(e) => setPrivacyPledge(e.target.checked)}
                />
                I agree to athlete privacy &amp; minor-safeguarding guidelines (reviewing only shared profiles).
              </label>
            </div>
            <div style={{ marginTop: 16 }}>
              <button type="submit" className="btn btn-green">
                <Shield size={16} /> Create Coach &amp; Enter Portal
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
