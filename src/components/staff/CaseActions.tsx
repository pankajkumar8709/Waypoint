import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArchiveRestore, ChevronDown, Crown, History, Lock, ShieldAlert, Sliders } from 'lucide-react';
import { useWaypointStore } from '../../store/useWaypointStore';
import { CaseClosureOutcome, DepartmentId, StaffCaseView, StaffUser, StudentCase, UrgencyTier } from '../../types/waypoint';
import {
  ActionStatus,
  BTN_PRIMARY,
  BTN_QUIET,
  BTN_SECONDARY,
  BTN_WARM,
  CARD,
  FOCUS,
  H3,
  INPUT,
  Modal,
  canSeeClosureDetail,
  firstNameOf,
  formatShortDate,
  formatTime,
  teamName,
  teamShort,
  useActionStatus,
} from './caseShared';

interface Props {
  c: StudentCase;
  view: StaffCaseView;
  staff: StaffUser;
  canWrite: boolean;
  emergencyOpen: boolean;
  onEmergencyOpenChange: (open: boolean) => void;
}

const OUTCOMES: { id: CaseClosureOutcome; label: (first: string) => string }[] = [
  { id: 'supported_and_stable', label: (f) => `${f} is supported and feeling steadier` },
  { id: 'no_longer_needed', label: () => 'Support is no longer needed' },
  { id: 'transferred_external', label: () => 'Moved to support outside the university' },
  { id: 'student_disengaged', label: (f) => `${f} has stepped back from support` },
];

const Disclosure: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <details className="group rounded-xl border border-cream-border bg-cream-linen/60">
    <summary className={`flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-forest-deep ${FOCUS}`}>
      {icon}
      {title}
      <ChevronDown className="ml-auto h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <div className="border-t border-cream-border p-3">{children}</div>
  </details>
);

/* ---------- emergency access dialog ---------- */

export const EmergencyDialog: React.FC<{
  /** True when the viewer's team is not on the case: the dialog must not reveal the student's name. */
  anonymous?: boolean;
  open: boolean;
  onClose: () => void;
  c: StudentCase;
  staff: StaffUser;
  onDone: (r: { ok: boolean; message: string }) => void;
  fallbackFocusId: string;
}> = ({ open, onClose, c, staff, onDone, fallbackFocusId, anonymous }) => {
  const { requestEmergencyAccess } = useWaypointStore();
  const first = anonymous ? 'The student' : firstNameOf(c.name);
  const [reason, setReason] = useState('');
  const [status, report, clear] = useActionStatus();

  useEffect(() => {
    if (open) {
      setReason('');
      clear();
    }
  }, [open, clear]);

  const long = reason.trim().length >= 10;

  return (
    <Modal
      open={open}
      onClose={onClose}
      fallbackFocusId={fallbackFocusId}
      title="Request emergency access"
      description={`Use this only when ${anonymous ? 'the student' : first}'s safety or wellbeing cannot wait for ${anonymous ? 'their' : first + "'s"} say-so.`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const res = requestEmergencyAccess(c.id, reason);
          if (res.ok) {
            onDone(res);
            onClose();
          } else {
            report(res);
          }
        }}
        className="space-y-3"
      >
        <ul className="space-y-1 rounded-xl border border-terracotta-border bg-terracotta-wash p-3 text-sm text-terracotta-ink">
          <li>Opens all four Passport fields for {staff.name} ({teamName(staff.team)}) for 4 hours.</li>
          <li>It is written to the case timeline and audit trail.</li>
          <li>
            <strong>{first} is told straight away</strong>, with your reason.
          </li>
          <li>Other teams' private notes stay private.</li>
        </ul>
        <div>
          <label htmlFor="em-reason" className="block text-sm font-semibold text-forest-deep">
            Why is this needed now? (at least 10 characters)
          </label>
          <textarea
            id="em-reason"
            data-autofocus
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={`${INPUT} mt-1 resize-y`}
            aria-describedby="em-count"
          />
          <p id="em-count" className="mt-1 text-xs text-forest-muted">
            {reason.trim().length} / 10 characters minimum
          </p>
        </div>
        <ActionStatus status={status} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={BTN_QUIET}>
            Cancel
          </button>
          <button type="submit" disabled={!long} className={BTN_WARM}>
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Open access for 4 hours
          </button>
        </div>
      </form>
    </Modal>
  );
};

/* ---------- main ---------- */

export const CaseActions: React.FC<Props> = ({ c, view, staff, canWrite, emergencyOpen, onEmergencyOpenChange }) => {
  const store = useWaypointStore();
  const { closeCase, transferLead, staffOverrideCase, counsellors, rulesConfig, simulatedNow } = store;
  const { reopenCase } = store;
  const first = firstNameOf(c.name);
  const closed = c.status === 'resolved' || !!c.closure;
  const lead = c.involvements.find((i) => i.role === 'lead');
  const iAmLead = !!lead && lead.team === staff.team;
  const canAdvanced = iAmLead || view.emergencyAccessActive;

  const [status, report] = useActionStatus();

  // close
  const [confirmClose, setConfirmClose] = useState(false);
  const [outcome, setOutcome] = useState<CaseClosureOutcome>('supported_and_stable');
  const [closeReason, setCloseReason] = useState('');
  const [followUp, setFollowUp] = useState('');

  // reopen
  const [confirmReopen, setConfirmReopen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  // transfer
  const transferTargets = c.involvements.filter((i) => i.status === 'active' && i.team !== lead?.team);
  const [transferTo, setTransferTo] = useState<DepartmentId | ''>('');

  // override
  const [ovUrgency, setOvUrgency] = useState<UrgencyTier>(c.urgency);
  const [ovSlot, setOvSlot] = useState('');
  const [ovReason, setOvReason] = useState('');
  const [ovStatus, ovReport] = useActionStatus();

  useEffect(() => {
    setOvUrgency(c.urgency);
  }, [c.urgency]);

  const openSlots = counsellors.flatMap((k) => k.slots.filter((s) => s.status !== 'booked').map((slot) => ({ slot, counsellor: k })));

  const doClose = (e: React.FormEvent) => {
    e.preventDefault();
    const res = report(closeCase(c.id, outcome, closeReason, followUp ? `${followUp}T09:00:00` : undefined));
    if (res.ok) {
      setConfirmClose(false);
      setCloseReason('');
      setFollowUp('');
    }
  };

  const doOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ovReason.trim()) {
      ovReport({ ok: false, message: 'A short written reason is needed for the audit trail before overriding.' });
      return;
    }
    const res = ovReport(staffOverrideCase(c.id, { urgency: ovUrgency, slotId: ovSlot || undefined }, ovReason.trim(), staff.name));
    if (res.ok) {
      setOvReason('');
      setOvSlot('');
    }
  };

  const doReopen = (e: React.FormEvent) => {
    e.preventDefault();
    const res = report(reopenCase(c.id, reopenReason.trim()));
    if (res.ok) {
      setConfirmReopen(false);
      setReopenReason('');
    }
  };

  const todayIso = simulatedNow.slice(0, 10);

  return (
    <section aria-labelledby={`actions-${c.id}`} className={CARD}>
      <h3 id={`actions-${c.id}`} tabIndex={-1} className={`${H3} focus:outline-none`}>
        Case actions
      </h3>

      <div className="mt-3 space-y-3">
        {/* Closure */}
        {closed ? (
          <div className="rounded-xl border border-cream-border bg-cream-linen p-3 text-sm text-forest-deep">
            <p className="flex items-center gap-1.5 font-semibold">
              <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
              {c.closure && !canSeeClosureDetail(c, view, staff.team)
                ? 'This case is closed'
                : `Case closed${c.closure ? ` on ${formatShortDate(c.closure.closedAt)}` : ''}`}
            </p>
            {c.closure && canSeeClosureDetail(c, view, staff.team) && (
              <p className="mt-1">
                {OUTCOMES.find((o) => o.id === c.closure!.outcome)?.label(first)}. {c.closure.reason}
                {c.closure.followUpDueIso ? ` A check-in is planned for ${formatShortDate(c.closure.followUpDueIso)}.` : ''}
              </p>
            )}
            {iAmLead && !confirmReopen && (
              <button type="button" onClick={() => setConfirmReopen(true)} className={`${BTN_SECONDARY} mt-2`}>
                Reopen case
              </button>
            )}
            {iAmLead && confirmReopen && (
              <form onSubmit={doReopen} className="mt-2 space-y-2" aria-label="Reopen case">
                <label htmlFor="reopen-reason" className="block text-xs font-semibold text-forest-deep">
                  Why is it being reopened? (required)
                </label>
                <textarea id="reopen-reason" rows={2} value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} className={`${INPUT} mt-1`} />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={!reopenReason.trim()} className={BTN_PRIMARY}>
                    Reopen case
                  </button>
                  <button type="button" onClick={() => setConfirmReopen(false)} className={BTN_QUIET}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : !iAmLead ? (
          <p className="flex items-start gap-2 rounded-xl border border-dashed border-cream-border p-3 text-sm text-forest-muted">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {lead
              ? `Only the lead team (${teamName(lead.team)}) can close this case or hand over the lead.`
              : 'No lead team is named, so nobody can close or hand over this case yet.'}
          </p>
        ) : (
          <>
            {!confirmClose ? (
              <button type="button" onClick={() => setConfirmClose(true)} className={BTN_SECONDARY}>
                <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                Close case
              </button>
            ) : (
              <form onSubmit={doClose} className="space-y-3 rounded-xl border border-eucalyptus bg-eucalyptus-wash p-3" aria-label="Close case">
                <p className="text-sm font-semibold text-forest-deep">
                  Wrap up {first}'s case? {first} gets a kind message and can start a new check-in at any time.
                </p>
                <div>
                  <label htmlFor="close-outcome" className="block text-xs font-semibold text-forest-deep">
                    How did it end?
                  </label>
                  <select id="close-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value as CaseClosureOutcome)} className={`${INPUT} mt-1 min-h-[44px]`}>
                    {OUTCOMES.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label(first)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="close-reason" className="block text-xs font-semibold text-forest-deep">
                    Reason (required)
                  </label>
                  <textarea id="close-reason" rows={2} value={closeReason} onChange={(e) => setCloseReason(e.target.value)} className={`${INPUT} mt-1`} />
                </div>
                <div>
                  <label htmlFor="close-follow" className="block text-xs font-semibold text-forest-deep">
                    Check in again on (optional)
                  </label>
                  <input id="close-follow" type="date" min={todayIso} value={followUp} onChange={(e) => setFollowUp(e.target.value)} className={`${INPUT} mt-1 min-h-[44px] sm:w-auto`} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="submit" disabled={!closeReason.trim()} className={BTN_PRIMARY}>
                    Yes, close the case
                  </button>
                  <button type="button" onClick={() => setConfirmClose(false)} className={BTN_QUIET}>
                    Keep it open
                  </button>
                </div>
              </form>
            )}

            <div className="rounded-xl border border-cream-border p-3">
              <label htmlFor="transfer-to" className="flex items-center gap-1.5 text-sm font-semibold text-forest-deep">
                <Crown className="h-4 w-4 text-butter-ink" aria-hidden="true" />
                Transfer lead
              </label>
              {transferTargets.length === 0 ? (
                <p className="mt-1 text-sm text-forest-muted">Another team needs to accept a referral and become active before it can lead.</p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <select id="transfer-to" value={transferTo} onChange={(e) => setTransferTo(e.target.value as DepartmentId)} className={`${INPUT} min-h-[44px] w-auto min-w-0 flex-1`}>
                    <option value="">Choose a team…</option>
                    {transferTargets.map((i) => (
                      <option key={i.team} value={i.team}>
                        {teamName(i.team)} ({i.staffName})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!transferTo}
                    onClick={() => {
                      if (!transferTo) return;
                      const res = report(transferLead(c.id, transferTo));
                      if (res.ok) setTransferTo('');
                    }}
                    className={BTN_SECONDARY}
                  >
                    Hand over lead
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Emergency access */}
        <div className="rounded-xl border border-cream-border p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-forest-deep">
            <ShieldAlert className="h-4 w-4 text-terracotta-ink" aria-hidden="true" />
            Emergency access
          </p>
          {view.emergencyAccessActive ? (
            <p className="mt-1 text-sm text-forest-deep">
              Active for you
              {(() => {
                const g = c.emergencyAccess.find((x) => x.staffId === staff.id && new Date(x.expiresIso).getTime() > new Date(simulatedNow).getTime());
                return g ? ` until ${formatTime(g.expiresIso)}` : '';
              })()}
              . {first} can see that it was used.
            </p>
          ) : (
            <>
              <p className="mt-1 text-sm text-forest-muted">Opens everything for 4 hours when someone's safety cannot wait. Logged, and {first} is told.</p>
              <button type="button" onClick={() => onEmergencyOpenChange(true)} className={`${BTN_SECONDARY} mt-2`}>
                Request emergency access
              </button>
            </>
          )}
        </div>

        <ActionStatus status={status} />

        {/* Advanced */}
        {canAdvanced ? (
          <>
            <Disclosure icon={<Sliders className="h-4 w-4 text-lavender-cta" aria-hidden="true" />} title="Advanced overrides">
              <form onSubmit={doOverride} className="space-y-3">
                <p className="text-sm text-forest-muted">A human decision that replaces what the triage rules suggested. A written reason is required and goes in the audit trail.</p>
                <div>
                  <label htmlFor="ovr-urgency" className="block text-xs font-semibold text-forest-deep">
                    Urgency tier
                  </label>
                  <select id="ovr-urgency" value={ovUrgency} onChange={(e) => setOvUrgency(e.target.value as UrgencyTier)} className={`${INPUT} mt-1 min-h-[44px]`}>
                    {(['mild', 'moderate', 'severe', 'safety'] as UrgencyTier[]).map((u) => (
                      <option key={u} value={u}>
                        {rulesConfig.tierLabels[u].staffBadge}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="rounded-xl bg-cream-linen px-3 py-2 text-sm text-forest-deep">
                  To bring in a different team, use <strong>Refer to another team</strong> in the Care team panel. That keeps {first}'s consent and the handover note intact.
                </p>
                <div>
                  <label htmlFor="ovr-slot" className="block text-xs font-semibold text-forest-deep">
                    Move to a different appointment (optional)
                  </label>
                  <select id="ovr-slot" value={ovSlot} onChange={(e) => setOvSlot(e.target.value)} className={`${INPUT} mt-1 min-h-[44px]`}>
                    <option value="">Keep current slot</option>
                    {openSlots.map(({ slot, counsellor }) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.dayLabel} {slot.timeLabel} · {counsellor.name}
                        {slot.reservedForEmergency ? ' (emergency slot)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ovr-reason" className="block text-xs font-semibold text-forest-deep">
                    Reason (required)
                  </label>
                  <textarea id="ovr-reason" rows={2} value={ovReason} onChange={(e) => setOvReason(e.target.value)} className={`${INPUT} mt-1`} placeholder="e.g. Duty clinician phone check confirmed priority slot" />
                </div>
                <button type="submit" className={BTN_SECONDARY}>
                  Apply override
                </button>
                <ActionStatus status={ovStatus} />
              </form>
            </Disclosure>

            <Disclosure icon={<History className="h-4 w-4 text-forest" aria-hidden="true" />} title={`Audit trail (${c.auditTrail.length})`}>
              {c.auditTrail.length === 0 ? (
                <p className="text-sm text-forest-muted">No routing or access events logged yet.</p>
              ) : (
                <ul className="space-y-2">
                  {c.auditTrail.map((a) => (
                    <li key={a.id} className="rounded-xl border border-cream-border bg-white px-3 py-2 text-sm">
                      <p className="font-semibold text-forest-deep">{a.action}</p>
                      <p className="text-xs text-forest-muted">
                        {a.actor} · {formatShortDate(a.timestamp)}, {formatTime(a.timestamp)}
                      </p>
                      <p className="mt-0.5 text-forest-deep">{a.details}</p>
                      {a.reason && <p className="mt-0.5 font-semibold text-lavender-ink">Reason: {a.reason}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Disclosure>
          </>
        ) : (
          <p className="flex items-start gap-2 text-sm text-forest-muted">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Overrides and the audit trail are for the lead team{lead ? ` (${teamShort(lead.team)})` : ''}.
          </p>
        )}
        {!canWrite && canAdvanced && <p className="text-sm text-forest-muted">Your team is not currently active on this case.</p>}
      </div>

      <EmergencyDialog fallbackFocusId={`actions-${c.id}`} open={emergencyOpen} onClose={() => onEmergencyOpenChange(false)} c={c} staff={staff} onDone={report} />
    </section>
  );
};
