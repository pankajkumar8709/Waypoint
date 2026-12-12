import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  History,
  Lock,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { useWaypointStore } from '../../store/useWaypointStore';
import { DepartmentId, UrgencyTier } from '../../types/waypoint';
import { UrgencyBadge } from '../common/UrgencyBadge';

export const SharedCaseDetail: React.FC = () => {
  const {
    cases,
    counsellors,
    selectedStaffCaseId,
    rulesConfig,
    staffConfirmSevereBooking,
    staffOverrideCase,
    staffRecordPassportView,
  } = useWaypointStore();

  const student = cases.find((c) => c.id === selectedStaffCaseId) ?? cases[0];

  const [overrideUrgency, setOverrideUrgency] = useState<UrgencyTier>(student.urgency);
  const [overrideTeam, setOverrideTeam] = useState<DepartmentId>(student.assignedTeam);
  const [overrideSlotId, setOverrideSlotId] = useState<string>('');
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [overrideSaved, setOverrideSaved] = useState(false);

  const [viewDept, setViewDept] = useState<DepartmentId>(student.assignedTeam);
  const [viewFeedback, setViewFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    setOverrideUrgency(student.urgency);
    setOverrideTeam(student.assignedTeam);
    setOverrideSlotId('');
    setOverrideReason('');
    setOverrideError(null);
    setViewDept(student.assignedTeam);
    setViewFeedback(null);
  }, [student.id, student.urgency, student.assignedTeam]);

  const openSlots = counsellors.flatMap((c) =>
    c.slots
      .filter((s) => s.status !== 'booked')
      .map((s) => ({ slot: s, counsellor: c }))
  );

  const consentedTeams = DEPARTMENTS_META.filter(
    (d) => student.consentByDepartment[d.id]?.enabled
  );

  const canViewQuiz = student.consentToShareQuiz || consentedTeams.length > 0;

  const handleOverrideSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReason.trim()) {
      setOverrideError('A short reason is required for the audit trail before overriding.');
      return;
    }
    setOverrideError(null);
    staffOverrideCase(
      student.id,
      {
        urgency: overrideUrgency,
        assignedTeam: overrideTeam,
        slotId: overrideSlotId || undefined,
      },
      overrideReason.trim()
    );
    setOverrideReason('');
    setOverrideSaved(true);
    setTimeout(() => setOverrideSaved(false), 3000);
  };

  const handleOpenPassport = () => {
    const hasConsent = student.consentByDepartment[viewDept]?.enabled;
    if (!hasConsent) {
      setViewFeedback(
        `Access blocked: ${student.name} has not granted Passport consent to ${
          DEPARTMENTS_META.find((d) => d.id === viewDept)?.name
        }.`
      );
      return;
    }
    staffRecordPassportView(student.id, viewDept, 'Dr. Priya Nair (Staff)');
    setViewFeedback(
      `Passport opened as ${
        DEPARTMENTS_META.find((d) => d.id === viewDept)?.shortName
      } — logged to student's "Who has seen what" audit.`
    );
  };

  return (
    <div className="space-y-5 rounded-3xl border border-cream-border bg-white p-5 shadow-editorial sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="font-serif text-2xl font-semibold text-forest-deep">{student.name}</h3>
            <UrgencyBadge urgency={student.urgency} context="staff" />
          </div>
          <p className="mt-1 text-xs text-forest-muted">
            {student.year} · {student.program} · Assigned:{' '}
            <strong className="text-forest-deep">
              {DEPARTMENTS_META.find((d) => d.id === student.assignedTeam)?.name}
            </strong>
          </p>
        </div>

        {student.urgency === 'severe' && student.booking && !student.booking.humanConfirmedByStaff && (
          <button
            type="button"
            onClick={() => staffConfirmSevereBooking(student.id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-xs font-semibold text-cream shadow-card hover:bg-forest-hover"
          >
            <ClipboardCheck className="h-4 w-4 text-butter" aria-hidden="true" />
            Confirm same-day human follow-up
          </button>
        )}

        {student.booking?.humanConfirmedByStaff && (
          <span className="inline-flex items-center gap-1 rounded-full border border-pistachio bg-pistachio-wash px-3 py-1 text-xs font-semibold text-pistachio-ink">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Confirmed by {student.booking.humanConfirmedByName}
          </span>
        )}
      </div>

      {/* Consent-Gated Summary & Quiz Outcome */}
      <div className="rounded-2xl border border-cream-border bg-cream-linen p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-forest-deep">
            Consent-Based Summary (Tell-It-Once Passport)
          </span>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-forest-muted">
            {consentedTeams.length} team(s) consented
          </span>
        </div>

        {!student.quizCompleted && !student.passportSummary ? (
          <p className="mt-2 text-xs text-forest-muted">
            Student has not completed a check-in yet.
          </p>
        ) : !canViewQuiz ? (
          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-border bg-rose-wash p-3.5 text-xs text-rose-ink">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Consent withheld:</strong> {student.name} chose not to share check-in details
              with staff yet. Only basic scheduling status is visible.
            </span>
          </div>
        ) : (
          <div className="mt-2.5 space-y-3">
            <p className="text-sm leading-relaxed text-forest-deep">{student.passportSummary}</p>

            {student.triageResult && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-lavender-border bg-lavender-wash px-3 py-1 font-semibold text-lavender-ink tabular-nums">
                  Score: {student.triageResult.score}/{student.triageResult.maxScore}
                </span>
                <span className="rounded-full border border-pistachio bg-pistachio-wash px-3 py-1 font-semibold text-pistachio-ink">
                  Route: {student.triageResult.recommendedChannel.replace(/_/g, ' ')}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-cream-border pt-3">
              <label htmlFor="passport-dept-select" className="text-xs font-medium text-forest-muted">
                Simulate team access as:
              </label>
              <select
                id="passport-dept-select"
                value={viewDept}
                onChange={(e) => setViewDept(e.target.value as DepartmentId)}
                className="rounded-xl border border-eucalyptus-input bg-white px-2.5 py-1.5 text-xs text-forest-deep"
              >
                {DEPARTMENTS_META.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortName}{' '}
                    {student.consentByDepartment[d.id]?.enabled ? '(Consented)' : '(Locked)'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleOpenPassport}
                className="inline-flex items-center gap-1 rounded-xl bg-forest px-3 py-1.5 text-xs font-semibold text-cream hover:bg-forest-hover"
              >
                <Eye className="h-3.5 w-3.5 text-pistachio" aria-hidden="true" />
                Log Passport view
              </button>
            </div>
            {viewFeedback && (
              <p className="text-xs font-semibold text-lavender-ink">{viewFeedback}</p>
            )}
          </div>
        )}
      </div>

      {/* Booking & Bridge Check-in History */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-pistachio bg-pistachio-wash p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Booking & Handoffs
          </h4>
          {student.booking ? (
            <div className="mt-2 text-sm text-forest-deep">
              <div className="font-semibold">{student.booking.slotLabel}</div>
              <div className="text-xs text-forest-muted">
                with {student.booking.counsellorName}
                {student.booking.isEmergencySlot ? ' · Reserved emergency slot' : ''}
              </div>
            </div>
          ) : student.suggestedSlot ? (
            <div className="mt-2 text-xs text-forest-deep">
              Suggested (awaiting student tap): <strong>{student.suggestedSlot.slotLabel}</strong>
            </div>
          ) : (
            <div className="mt-2 text-xs text-forest-muted">
              No 1-to-1 booking ({student.status.replace(/_/g, ' ')})
            </div>
          )}

          {student.handoffs.length > 0 && (
            <div className="mt-3 border-t border-pistachio pt-2.5">
              <div className="text-[11px] font-semibold text-pistachio-ink">Department Handoffs</div>
              <ul className="mt-1 space-y-1 text-xs text-forest-deep">
                {student.handoffs.map((h) => (
                  <li key={h.id}>
                    {h.fromTeam} → <strong>{h.toTeam}</strong>: {h.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-cream-border bg-cream p-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-deep">
            <ShieldAlert className="h-3.5 w-3.5 text-lavender-cta" aria-hidden="true" />
            Bridge Check-Ins ({student.checkIns.length})
          </h4>
          {student.checkIns.length === 0 ? (
            <p className="mt-2 text-xs text-forest-muted">No bridge check-ins yet.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-xs">
              {student.checkIns.slice(0, 4).map((chk) => (
                <li
                  key={chk.id}
                  className="rounded-xl border border-cream-border bg-white px-2.5 py-1.5 text-forest-deep"
                >
                  <strong className="capitalize">{chk.feeling}</strong>
                  {chk.note ? ` — ${chk.note}` : ''}
                  {chk.escalatedTo && (
                    <span className="ml-1.5 font-semibold text-terracotta-ink">(Escalated)</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Staff Override Controls — Muted Lavender Colour Block */}
      <form
        onSubmit={handleOverrideSubmit}
        className="rounded-2xl border border-lavender-border bg-lavender-wash p-4 sm:p-5"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-lavender-ink">
          <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
          Human Override Controls (Logged to Audit Trail)
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ovr-urgency" className="block text-[11px] font-semibold text-forest-deep">
              Urgency tier
            </label>
            <select
              id="ovr-urgency"
              value={overrideUrgency}
              onChange={(e) => setOverrideUrgency(e.target.value as UrgencyTier)}
              className="mt-1 w-full rounded-xl border border-eucalyptus-input bg-white px-2.5 py-1.5 text-xs text-forest-deep"
            >
              {(['mild', 'moderate', 'severe', 'safety'] as UrgencyTier[]).map((u) => (
                <option key={u} value={u}>
                  {rulesConfig.tierLabels[u].staffBadge}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ovr-team" className="block text-[11px] font-semibold text-forest-deep">
              Assigned team
            </label>
            <select
              id="ovr-team"
              value={overrideTeam}
              onChange={(e) => setOverrideTeam(e.target.value as DepartmentId)}
              className="mt-1 w-full rounded-xl border border-eucalyptus-input bg-white px-2.5 py-1.5 text-xs text-forest-deep"
            >
              {DEPARTMENTS_META.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ovr-slot" className="block text-[11px] font-semibold text-forest-deep">
              Reassign slot (optional)
            </label>
            <select
              id="ovr-slot"
              value={overrideSlotId}
              onChange={(e) => setOverrideSlotId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-eucalyptus-input bg-white px-2.5 py-1.5 text-xs text-forest-deep"
            >
              <option value="">Keep current slot</option>
              {openSlots.map(({ slot, counsellor }) => (
                <option key={slot.id} value={slot.id}>
                  {slot.dayLabel} {slot.timeLabel} · {counsellor.name}
                  {slot.reservedForEmergency ? ' (Emergency)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            aria-label="Override reason (required)"
            value={overrideReason}
            onChange={(e) => {
              setOverrideReason(e.target.value);
              setOverrideError(null);
            }}
            placeholder="Required reason for override (e.g., Duty clinician phone check confirmed priority slot)..."
            className="flex-1 rounded-xl border border-eucalyptus-input bg-white px-3 py-2 text-xs text-forest-deep placeholder:text-forest-subtle"
          />
          <button
            type="submit"
            className="rounded-xl bg-lavender-cta px-4 py-2 text-xs font-semibold text-white hover:bg-lavender-hover"
          >
            Apply override
          </button>
        </div>

        {overrideError && (
          <p role="alert" className="mt-2 flex items-center gap-1 text-xs font-semibold text-terracotta-ink">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {overrideError}
          </p>
        )}
        {overrideSaved && (
          <p role="status" className="mt-2 text-xs font-semibold text-pistachio-ink">
            Override applied and recorded in audit trail.
          </p>
        )}
      </form>

      {/* Audit Trail */}
      <div className="rounded-2xl border border-cream-border bg-cream-linen p-4">
        <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest-deep">
          <History className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
          Audit Trail ({student.auditTrail.length})
        </h4>
        {student.auditTrail.length === 0 ? (
          <p className="mt-2 text-xs text-forest-muted">No routing or booking events logged yet.</p>
        ) : (
          <ul className="mt-2.5 space-y-2">
            {student.auditTrail.map((aud) => (
              <li
                key={aud.id}
                className="rounded-xl border border-cream-border bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-semibold text-forest-deep">{aud.action}</span>
                  <span className="text-[11px] text-forest-subtle">
                    {aud.actor} ·{' '}
                    {new Date(aud.timestamp).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-0.5 text-forest-muted">{aud.details}</p>
                {aud.reason && (
                  <p className="mt-0.5 font-semibold text-lavender-ink">Reason: {aud.reason}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
