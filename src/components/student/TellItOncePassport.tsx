import React, { useEffect, useState } from 'react';
import { Check, Eye, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { useWaypointStore } from '../../store/useWaypointStore';
import { PassportField } from '../../types/waypoint';

const FIELD_LABELS: { id: PassportField; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'topics', label: 'Topics' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'checkins', label: 'Check-ins' },
];

export const TellItOncePassport: React.FC = () => {
  const {
    activeStudent,
    toggleDepartmentConsent,
    toggleDepartmentField,
    updatePassportSummary,
  } = useWaypointStore();

  const [draftSummary, setDraftSummary] = useState(activeStudent.passportSummary);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftSummary(activeStudent.passportSummary);
  }, [activeStudent.id, activeStudent.passportSummary]);

  const enabledCount = Object.values(activeStudent.consentByDepartment).filter(
    (d) => d.enabled
  ).length;

  const handleSaveSummary = () => {
    updatePassportSummary(activeStudent.id, draftSummary);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="space-y-6">
      {/* Header & Template Summary — Muted Lavender Editorial Block */}
      <section className="rounded-3xl border border-lavender-border bg-lavender-wash p-6 shadow-editorial sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender-cta px-3 py-1 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Tell-It-Once Passport
            </span>
            <h2 className="mt-2.5 font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
              Share your story once—only with teams you choose
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-forest-deep/85">
              Instead of repeating yourself across 12 university departments, this consent-based
              summary travels with you. Toggle any team off at any time to revoke access.
            </p>
          </div>
          <div className="rounded-2xl border border-lavender-border bg-white px-4 py-2.5 text-right shadow-card">
            <div className="text-xs font-medium text-forest-muted">Teams with access</div>
            <div className="font-serif text-2xl font-semibold tabular-nums text-lavender-ink">
              {enabledCount} / 12
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-lavender-border bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="passport-summary-input"
              className="text-xs font-semibold uppercase tracking-wider text-forest-deep"
            >
              Your shared summary (template-built, editable by you)
            </label>
            <span className="text-[11px] font-medium text-forest-muted">
              No AI generation · Plain facts only
            </span>
          </div>
          <textarea
            id="passport-summary-input"
            rows={3}
            value={draftSummary}
            onChange={(e) => setDraftSummary(e.target.value)}
            placeholder="Complete a check-in to auto-fill a gentle summary, or write a short note in your own words..."
            className="mt-2 w-full rounded-xl border border-eucalyptus-input bg-cream/50 p-3 text-sm text-forest-deep focus:bg-white focus:outline-none"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-forest-muted">
              {activeStudent.passportSummaryConfirmed
                ? 'Confirmed for consented teams'
                : 'Not shared until you turn on a team below'}
            </span>
            <button
              type="button"
              onClick={handleSaveSummary}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-hover"
            >
              <Check className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
              {savedNotice ? 'Saved!' : 'Save my wording'}
            </button>
          </div>
        </div>
      </section>

      {/* Per-department Toggles across all 12 departments */}
      <section className="rounded-3xl border border-cream-border bg-white p-6 shadow-card sm:p-7">
        <h3 className="font-serif text-xl font-semibold text-forest-deep">
          Per-department sharing controls (all 12 campus teams)
        </h3>
        <p className="mt-1 text-xs text-forest-muted">
          Choose which departments can view your Passport and exactly which fields they see.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {DEPARTMENTS_META.map((dept) => {
            const consent = activeStudent.consentByDepartment[dept.id];
            const isEnabled = consent?.enabled ?? false;

            return (
              <div
                key={dept.id}
                className={`rounded-2xl border p-4 transition ${
                  isEnabled
                    ? 'border-pistachio bg-pistachio-wash'
                    : 'border-cream-border bg-cream-linen'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {isEnabled ? (
                        <Unlock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-forest-muted" aria-hidden="true" />
                      )}
                      <span className="text-sm font-semibold text-forest-deep">{dept.name}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-forest-muted">{dept.description}</p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    aria-label={`Share passport with ${dept.name}`}
                    onClick={() => toggleDepartmentConsent(activeStudent.id, dept.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      isEnabled ? 'bg-forest' : 'bg-eucalyptus-input'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        isEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {isEnabled && (
                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-pistachio pt-2.5">
                    {FIELD_LABELS.map((f) => {
                      const active = consent.sharedFields.includes(f.id);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            toggleDepartmentField(activeStudent.id, dept.id, f.id)
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            active
                              ? 'bg-white text-lavender-ink border border-lavender-border'
                              : 'bg-cream-linen text-forest-subtle line-through'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Who has seen what */}
      <section className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card sm:p-7">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-forest" aria-hidden="true" />
          <h3 className="font-serif text-xl font-semibold text-forest-deep">
            Who has seen what
          </h3>
        </div>
        <p className="mt-1 text-xs text-forest-muted">
          Every time a consented staff member opens your Passport, it appears here automatically.
        </p>

        {activeStudent.departmentAccessLog.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-cream-border bg-white p-6 text-center text-xs text-forest-muted">
            No staff member has viewed your Passport yet. (Tip: Open a case in Staff View and click
            "Log Passport view" to see live audit logging here.)
          </div>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {activeStudent.departmentAccessLog.map((ev) => {
              const deptName =
                DEPARTMENTS_META.find((d) => d.id === ev.departmentId)?.name ?? ev.departmentId;
              return (
                <li
                  key={ev.id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-cream-border bg-white p-4 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-semibold text-forest-deep">
                      {ev.staffName} · <span className="text-forest">{deptName}</span>
                    </div>
                    <div className="text-forest-muted">
                      Viewed: {ev.viewedFields.join(', ')} — {ev.note}
                    </div>
                  </div>
                  <span className="shrink-0 text-forest-subtle">
                    {new Date(ev.timestamp).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
