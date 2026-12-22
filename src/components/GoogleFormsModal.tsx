import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import type { PatientCase } from '../types/clinic';
import {
  clearCachedGoogleToken,
  googleSignInForForms,
  googleSignOutForForms,
  initGoogleAuth,
} from '../utils/googleAuth';
import {
  createClinicIntakeGoogleForm,
  extractFormId,
  fetchGoogleFormCases,
  INTAKE_FORM_FIELDS_PREVIEW,
  INTAKE_FORM_TITLE,
  loadLinkedGoogleForm,
  saveLinkedGoogleForm,
  type FormSyncResult,
  type LinkedGoogleForm,
} from '../utils/googleFormsApi';

interface GoogleFormsModalProps {
  open: boolean;
  existingCases: PatientCase[];
  onClose: () => void;
  onImportCases: (incoming: PatientCase[], mode: 'append' | 'replace') => void;
  onNotify: (message: string) => void;
}

export function GoogleFormsModal({
  open,
  existingCases,
  onClose,
  onImportCases,
  onNotify,
}: GoogleFormsModalProps) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [linkedForm, setLinkedForm] = useState<LinkedGoogleForm | null>(() =>
    loadLinkedGoogleForm()
  );
  const [manualFormInput, setManualFormInput] = useState('');

  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [syncResult, setSyncResult] = useState<FormSyncResult | null>(null);

  useEffect(() => {
    const unsub = initGoogleAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (open) {
      setError('');
      setSyncResult(null);
      setConfirmCreateOpen(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSignIn = async () => {
    setError('');
    setIsSigningIn(true);
    try {
      const res = await googleSignInForForms();
      setUser(res.user);
      setAccessToken(res.accessToken);
    } catch {
      setError('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await googleSignOutForForms();
    setUser(null);
    setAccessToken(null);
    setSyncResult(null);
  };

  const handleExpiredToken = () => {
    clearCachedGoogleToken();
    setAccessToken(null);
    setError('Your Google session expired. Please sign in with Google again to continue.');
  };

  const handleCreateConfirmed = async () => {
    if (!accessToken) {
      handleExpiredToken();
      return;
    }
    setCreating(true);
    setError('');
    try {
      const created = await createClinicIntakeGoogleForm(accessToken);
      setLinkedForm(created);
      saveLinkedGoogleForm(created);
      setConfirmCreateOpen(false);
      onNotify('Google Form created and linked to your dashboard.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create Google Form.';
      if (msg === 'AUTH_EXPIRED') handleExpiredToken();
      else setError(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleLinkExisting = () => {
    setError('');
    const extracted = extractFormId(manualFormInput);
    if (!extracted) {
      setError('Paste a valid Google Form URL or Form ID.');
      return;
    }
    const next: LinkedGoogleForm = {
      formId: extracted,
      title: 'Linked Google Form',
      responderUri: `https://docs.google.com/forms/d/${extracted}/viewform`,
      editUri: `https://docs.google.com/forms/d/${extracted}/edit`,
      linkedAt: new Date().toISOString(),
    };
    setLinkedForm(next);
    saveLinkedGoogleForm(next);
    setManualFormInput('');
    setSyncResult(null);
    onNotify('Linked existing Google Form.');
  };

  const handleSync = async () => {
    if (!linkedForm) return;
    if (!accessToken) {
      handleExpiredToken();
      return;
    }
    setSyncing(true);
    setError('');
    setSyncResult(null);
    try {
      const result = await fetchGoogleFormCases(accessToken, linkedForm.formId);
      setSyncResult(result);
      const updated: LinkedGoogleForm = {
        ...linkedForm,
        title: result.formTitle,
        responderUri: result.responderUri,
        lastSyncedAt: new Date().toISOString(),
      };
      setLinkedForm(updated);
      saveLinkedGoogleForm(updated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sync form responses.';
      if (msg === 'AUTH_EXPIRED') handleExpiredToken();
      else setError(msg);
    } finally {
      setSyncing(false);
    }
  };

  const existingIds = new Set(existingCases.map((c) => c.id.toLowerCase()));
  const newCasesCount = syncResult
    ? syncResult.validCases.filter((c) => !existingIds.has(c.id.toLowerCase())).length
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Google Forms Intake & Live Sync"
        className="relative z-10 w-full max-w-2xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Google Forms — Create Intake Form & Live Sync
            </h2>
            <p className="mt-0.5 text-xs text-ink-subtle">
              Creates a structured Google Form in your account and syncs submissions directly into the Case Log.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Forms modal"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5 text-sm">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-xs text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isCheckingAuth ? (
            <div className="py-10 text-center text-xs text-ink-subtle">
              Checking Google session...
            </div>
          ) : !accessToken ? (
            /* Styled Signed-Out Connect State with Official Sign in with Google button */
            <div className="flex flex-col items-center rounded-xl border border-line bg-surface-muted/40 px-6 py-10 text-center">
              <h3 className="text-base font-semibold text-ink">
                Connect your Google Account
              </h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-ink-muted">
                Sign in with Google to create the structured Internal Medicine synthetic intake form in Google Forms and read submitted responses directly into this dashboard. Your access token stays strictly in memory for this session.
              </p>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void handleSignIn()}
                className="mt-5 inline-flex items-center gap-3 rounded-md border border-[#747775] bg-white px-4 py-2.5 text-sm font-medium text-[#1f1f1f] transition-colors hover:bg-[#f8fafd] disabled:opacity-60"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Signed-in account bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface-muted/40 px-4 py-2.5 text-xs">
                <div className="text-ink-muted">
                  Connected as{' '}
                  <span className="font-semibold text-ink">
                    {user?.email || user?.displayName || 'Google User'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-ink"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>

              {/* Linked Form Status Card */}
              {linkedForm ? (
                <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-stable">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Form Linked
                      </div>
                      <h3 className="mt-0.5 text-sm font-semibold text-ink">
                        {linkedForm.title}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-subtle">
                        ID: {linkedForm.formId}
                        {linkedForm.lastSyncedAt
                          ? ` · Last synced ${linkedForm.lastSyncedAt.slice(0, 16).replace('T', ' ')} UTC`
                          : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setLinkedForm(null);
                        saveLinkedGoogleForm(null);
                        setSyncResult(null);
                      }}
                      className="text-xs font-medium text-ink-subtle hover:text-danger"
                    >
                      Unlink
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={syncing}
                      onClick={() => void handleSync()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 dark:bg-teal dark:text-slate-950 whitespace-nowrap"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                      {syncing ? 'Syncing responses...' : 'Sync Responses Now'}
                    </button>

                    <a
                      href={linkedForm.responderUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                    >
                      Open Fillable Form
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <a
                      href={linkedForm.editUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                    >
                      Edit in Google Forms
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </section>
              ) : (
                /* Create New Form or Link Existing */
                <div className="space-y-4">
                  {confirmCreateOpen ? (
                    <section className="space-y-3 rounded-xl border border-teal/50 bg-teal-soft/30 p-4 text-xs">
                      <h3 className="text-sm font-semibold text-ink">
                        Confirm: Create new Google Form in your account?
                      </h3>
                      <p className="text-ink-muted">
                        This will create a new form titled{' '}
                        <span className="font-semibold text-ink">“{INTAKE_FORM_TITLE}”</span>{' '}
                        with 3 sections and 25 structured fields matching your dashboard:
                      </p>
                      <ul className="list-disc space-y-0.5 pl-4 text-ink-muted">
                        {INTAKE_FORM_FIELDS_PREVIEW.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setConfirmCreateOpen(false)}
                          className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium text-ink-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={creating}
                          onClick={() => void handleCreateConfirmed()}
                          className="rounded-lg bg-navy px-3.5 py-1.5 font-medium text-white hover:opacity-90 disabled:opacity-50 dark:bg-teal dark:text-slate-950"
                        >
                          {creating ? 'Creating form...' : 'Confirm & Create Form'}
                        </button>
                      </div>
                    </section>
                  ) : (
                    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-4">
                      <div>
                        <h3 className="text-sm font-semibold text-ink">
                          Create the Intake Form Automatically
                        </h3>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          Builds all demographics, vitals, symptoms, disposition, and 13 disease-specific biomarker fields matching your dashboard schema.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmCreateOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 dark:bg-teal dark:text-slate-950 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create Google Form
                      </button>
                    </section>
                  )}

                  <section className="rounded-xl border border-line bg-surface p-4">
                    <h3 className="text-xs font-semibold text-ink">
                      Or Link an Existing Google Form
                    </h3>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        value={manualFormInput}
                        onChange={(e) => setManualFormInput(e.target.value)}
                        placeholder="Paste Google Form URL or Form ID..."
                        className="flex-1 rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink focus:border-teal focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleLinkExisting}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Link
                      </button>
                    </div>
                  </section>
                </div>
              )}

              {/* Sync Preview Results */}
              {syncResult && (
                <section className="space-y-3 rounded-xl border border-line-strong bg-surface-muted/40 p-4 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">
                        Sync Results
                      </h3>
                      <p className="mt-0.5 text-ink-muted tabular-nums">
                        {syncResult.totalResponses} total submissions found ·{' '}
                        <span className="font-semibold text-ink">
                          {syncResult.validCases.length}
                        </span>{' '}
                        valid ·{' '}
                        <span className="font-semibold text-teal">
                          {newCasesCount} new
                        </span>{' '}
                        not yet in dashboard
                      </p>
                      {syncResult.errors.length > 0 && (
                        <ul className="mt-2 list-disc space-y-0.5 pl-4 text-danger">
                          {syncResult.errors.slice(0, 3).map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {syncResult.validCases.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onImportCases(syncResult.validCases, 'append');
                            setSyncResult(null);
                            onClose();
                          }}
                          className="rounded-lg bg-navy px-3 py-1.5 font-medium text-white hover:opacity-90 dark:bg-teal dark:text-slate-950 whitespace-nowrap"
                        >
                          Append New ({newCasesCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onImportCases(syncResult.validCases, 'replace');
                            setSyncResult(null);
                            onClose();
                          }}
                          className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
                        >
                          Replace All
                        </button>
                      </div>
                    )}
                  </div>

                  {syncResult.totalResponses === 0 && (
                    <p className="text-ink-subtle">
                      No submissions yet. Open the fillable form link above, submit a synthetic test case, then click Sync Responses Now.
                    </p>
                  )}
                </section>
              )}

              {/* Option to create another fresh form even when one is linked */}
              {linkedForm && !confirmCreateOpen && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setConfirmCreateOpen(true)}
                    className="text-xs font-medium text-teal hover:underline"
                  >
                    Create a new intake form instead
                  </button>
                </div>
              )}

              {linkedForm && confirmCreateOpen && (
                <section className="space-y-3 rounded-xl border border-teal/50 bg-teal-soft/30 p-4 text-xs">
                  <h3 className="text-sm font-semibold text-ink">
                    Confirm: Create another Google Form in your account?
                  </h3>
                  <p className="text-ink-muted">
                    This replaces the linked reference in this browser with a brand-new form titled “{INTAKE_FORM_TITLE}”. Your previous form stays untouched in Google Drive.
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmCreateOpen(false)}
                      className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium text-ink-muted"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={creating}
                      onClick={() => void handleCreateConfirmed()}
                      className="rounded-lg bg-navy px-3.5 py-1.5 font-medium text-white disabled:opacity-50 dark:bg-teal dark:text-slate-950"
                    >
                      {creating ? 'Creating...' : 'Confirm & Create Form'}
                    </button>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
