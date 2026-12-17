import { CheckCircle2, Trash2, UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AgeCategory, AthleteProfile } from '../types/athlete';

interface RegistrationPageProps {
  activeAthlete: AthleteProfile | null;
  defaultFacilitatorName?: string;
  onRegister: (athlete: AthleteProfile) => void;
  onDeleteAthlete: (id: string) => void;
}

export function RegistrationPage({
  activeAthlete,
  defaultFacilitatorName = '',
  onRegister,
  onDeleteAthlete,
}: RegistrationPageProps) {
  const [athleteId, setAthleteId] = useState(
    () => `ATH-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [displayName, setDisplayName] = useState('');
  const [ageCategory, setAgeCategory] = useState<AgeCategory>('U16');
  const [district, setDistrict] = useState('');
  const [schoolOrCollege, setSchoolOrCollege] = useState('');
  const [facilitatedBy, setFacilitatedBy] = useState(defaultFacilitatorName);
  const [consentGiven, setConsentGiven] = useState(false);
  const [guardianConsentGiven, setGuardianConsentGiven] = useState(false);
  const [isPublicPassport, setIsPublicPassport] = useState(false);
  const [sharedWithCoaches, setSharedWithCoaches] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const isUnder18 = ageCategory !== 'OPEN';

  const handleAthleteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!athleteId.trim() || !displayName.trim() || !district.trim() || !schoolOrCollege.trim()) {
      setError('Please fill in all required athlete fields.');
      return;
    }
    if (!consentGiven) {
      setError('Athlete consent for on-device pose assessment is required.');
      return;
    }
    if (isUnder18 && !guardianConsentGiven) {
      setError('Parent / guardian consent is required for athletes under 18 (U14, U16, U19).');
      return;
    }
    setError(null);
    const now = new Date().toISOString();
    const createdId = athleteId.trim();
    const createdName = displayName.trim();

    onRegister({
      id: createdId,
      displayName: createdName,
      ageCategory,
      district: district.trim(),
      schoolOrCollege: schoolOrCollege.trim(),
      consentGiven: true,
      guardianConsentGiven: isUnder18 ? true : undefined,
      consentTimestamp: now,
      isPublicPassport,
      sharedWithCoaches,
      facilitatedBy: facilitatedBy.trim() || undefined,
      isDemo: false,
      createdAt: now,
    });

    setSavedNotice(
      `Profile saved for ${createdName} (${createdId}) and activated for your Athlete session.`
    );
    setDisplayName('');
    setDistrict('');
    setSchoolOrCollege('');
    setConsentGiven(false);
    setGuardianConsentGiven(false);
    setIsPublicPassport(false);
    setSharedWithCoaches(false);
    setAthleteId(`ATH-${Math.floor(1000 + Math.random() * 9000)}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <span className="badge badge-coral" style={{ marginBottom: 8 }}>
          ATHLETE RBAC SESSION &middot; /athlete/register
        </span>
        <h1 className="editorial-h1">Athlete Profile &amp; Registration</h1>
        <p className="editorial-subtitle">
          Register a private athlete profile. Other athletes&apos; records are never disclosed here.
        </p>
      </div>

      <form className="card" onSubmit={handleAthleteSubmit}>
        <div className="card-header">
          <h2 className="card-title">New Athlete Profile</h2>
          <span className="badge badge-green">Private by Default</span>
        </div>

        <div className="alert alert-info" style={{ marginBottom: 14 }}>
          <span>
            Privacy Notice: No phone numbers, addresses, or raw videos are stored. Profiles stay private unless you explicitly opt in to sharing.
          </span>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }} role="alert">
            <span>{error}</span>
          </div>
        )}

        {savedNotice && (
          <div className="alert alert-success" style={{ marginBottom: 14 }} role="status">
            <CheckCircle2 size={18} />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="form-grid">
          <div className="field">
            <label htmlFor="ath-id">Athlete ID</label>
            <input
              id="ath-id"
              className="input"
              value={athleteId}
              onChange={(e) => setAthleteId(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ath-name">Name / Display Name</label>
            <input
              id="ath-name"
              className="input"
              placeholder="e.g., Arjun K."
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ath-age">Age Category</label>
            <select
              id="ath-age"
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
            <label htmlFor="ath-district">District</label>
            <input
              id="ath-district"
              className="input"
              placeholder="e.g., Thanjavur"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ath-school">School / College</label>
            <input
              id="ath-school"
              className="input"
              placeholder="e.g., Govt. High School"
              value={schoolOrCollege}
              onChange={(e) => setSchoolOrCollege(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ath-facilitator">PE Teacher / Facilitator (Optional)</label>
            <input
              id="ath-facilitator"
              className="input"
              placeholder="Leave blank if self-assessing"
              value={facilitatedBy}
              onChange={(e) => setFacilitatedBy(e.target.value)}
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
            Athlete consent: I agree to on-device camera pose analysis (no raw video uploaded).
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

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={isPublicPassport}
              onChange={(e) => setIsPublicPassport(e.target.checked)}
            />
            Allow optional QR Growth Passport sharing (off by default).
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
            <input
              type="checkbox"
              checked={sharedWithCoaches}
              onChange={(e) => setSharedWithCoaches(e.target.checked)}
            />
            Voluntarily share my scorecard with Coach / Scout Discovery (optional, off by default).
          </label>
        </div>

        <div style={{ marginTop: 16 }}>
          <button type="submit" className="btn btn-primary">
            <UserPlus size={16} /> Save Athlete Profile
          </button>
        </div>
      </form>

      {activeAthlete && !activeAthlete.isDemo && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">My Active Athlete Profile</h3>
            <span className={`badge ${activeAthlete.sharedWithCoaches ? 'badge-green' : 'badge-neutral'}`}>
              {activeAthlete.sharedWithCoaches ? 'Shared w/ Coaches' : 'Private'}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <strong>{activeAthlete.displayName}</strong> ({activeAthlete.id})
              <div className="muted">
                {activeAthlete.ageCategory} &middot; {activeAthlete.district} &middot; {activeAthlete.schoolOrCollege}
              </div>
            </div>
            <button
              className="btn btn-sm btn-danger"
              onClick={() => {
                onDeleteAthlete(activeAthlete.id);
                setSavedNotice(null);
              }}
            >
              <Trash2 size={14} /> Delete My Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
