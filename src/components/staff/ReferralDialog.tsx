import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HeartHandshake, Quote, Send } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { buildHandoverNote } from '../../engine/careTeam';
import { ConsentBasis, DepartmentId, Referral, StaffUser, StudentCase } from '../../types/waypoint';
import type { ActionResult, CreateReferralInput } from '../../store/useWaypointStore';
import { ActionStatus, BTN_PRIMARY, BTN_QUIET, INPUT, Modal, firstNameOf, possessive, teamName, useActionStatus } from './caseShared';

interface Props {
  open: boolean;
  onClose: () => void;
  c: StudentCase;
  staff: StaffUser;
  referrals: Referral[];
  createReferral: (input: CreateReferralInput) => ActionResult;
  /** Called with the final successful result so the page can announce it after the dialog closes. */
  onSent: (r: ActionResult) => void;
}

export const ReferralDialog: React.FC<Props> = ({ open, onClose, c, staff, referrals, createReferral, onSent }) => {
  const first = firstNameOf(c.name);
  const [toTeam, setToTeam] = useState<DepartmentId | ''>('');
  const [reason, setReason] = useState('');
  const [basis, setBasis] = useState<ConsentBasis>('student_consent');
  const [status, report, clear] = useActionStatus();

  useEffect(() => {
    if (open) {
      setToTeam('');
      setReason('');
      setBasis('student_consent');
      clear();
    }
  }, [open, clear]);

  const options = useMemo(() => {
    const blocked = new Set<string>([staff.team]);
    c.involvements.forEach((i) => {
      if (i.status === 'invited' || i.status === 'active') blocked.add(i.team);
    });
    referrals.forEach((r) => {
      if (r.caseId === c.id && r.status === 'pending') blocked.add(r.toTeam);
    });
    return DEPARTMENTS_META.filter((d) => !blocked.has(d.id));
  }, [c, referrals, staff.team]);

  const note = useMemo(
    () => (toTeam ? buildHandoverNote(c, staff.team, toTeam, basis) : ''),
    [c, staff.team, toTeam, basis]
  );

  const consentOn = toTeam ? !!c.consentByDepartment[toTeam]?.enabled : false;
  const needsWhy = basis !== 'student_consent';
  const failed = !!status && !status.ok;
  const sendBlocked = !toTeam || !reason.trim();
  const sendHint = !toTeam ? 'Choose a team to send' : 'Add a reason to send';
  const alertRef = useRef<HTMLDivElement>(null);

  // A blocked send is explained at the top of the dialog and brought into view, never left below the fold.
  useEffect(() => {
    if (failed) {
      alertRef.current?.scrollIntoView({ block: 'nearest' });
      alertRef.current?.focus();
    }
  }, [failed, status]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toTeam) return;
    const res = createReferral({ caseId: c.id, toTeam, reason: reason.trim(), consentBasis: basis });
    if (res.ok) {
      onSent(res);
      onClose();
    } else {
      report(res);
    }
  };

  const BASES: { id: ConsentBasis; label: string; hint: string }[] = [
    { id: 'student_consent', label: `${first} agreed (recommended)`, hint: `${first} has said yes to sharing with this team in ${possessive(c)} Passport.` },
    { id: 'necessary', label: `Necessary to keep ${first} safe or supported`, hint: 'Explain why below. This is logged in the audit trail.' },
    { id: 'emergency', label: 'Emergency', hint: `Explain why below. This is logged and shown to ${first}.` },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Refer ${first} to another team`}
      description="One shared case: the new team joins this timeline rather than starting again."
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_QUIET}>
            Cancel
          </button>
          {sendBlocked && (
            <p id="referral-send-hint" className="mr-auto self-center text-sm text-forest-muted">
              {sendHint}
            </p>
          )}
          <button
            type="submit"
            form="referral-form"
            disabled={sendBlocked}
            aria-describedby={sendBlocked ? 'referral-send-hint' : undefined}
            className={BTN_PRIMARY}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send referral
          </button>
        </>
      }
    >
      <form id="referral-form" onSubmit={submit} className="space-y-4 pb-3">
        {failed && (
          <div
            ref={alertRef}
            role="alert"
            tabIndex={-1}
            className="rounded-xl border border-butter-border bg-butter-wash p-3 text-sm text-butter-ink focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
          >
            <p className="font-semibold">Let's pause here</p>
            <p className="mt-0.5">{status?.message}</p>
            {basis === 'student_consent' && (
              <p className="mt-1">If it cannot wait, choose &quot;Necessary&quot; or &quot;Emergency&quot; below and say why.</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="ref-team" className="block text-sm font-semibold text-forest-deep">
            Which team?
          </label>
          <select
            id="ref-team"
            data-autofocus
            required
            value={toTeam}
            onChange={(e) => {
              setToTeam(e.target.value as DepartmentId);
              clear();
            }}
            className={`${INPUT} mt-1 min-h-[44px]`}
          >
            <option value="">Choose a team…</option>
            {options.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
                {c.consentByDepartment[d.id]?.enabled ? ` (${first} has agreed to share)` : ''}
              </option>
            ))}
          </select>
          {toTeam && (
            <p className="mt-1 text-sm text-forest-muted">
              {consentOn
                ? `${first} has agreed to share with ${teamName(toTeam)}.`
                : `${first} has not yet agreed to share with ${teamName(toTeam)}. You can ask ${first} first, or use another basis below.`}
            </p>
          )}
        </div>

        <section aria-labelledby="ref-preview" className="rounded-2xl border border-pistachio bg-pistachio-wash p-4 sm:p-5">
          <h3 id="ref-preview" className="flex items-center gap-2 font-serif text-xl font-semibold text-pistachio-ink">
            <HeartHandshake className="h-5 w-5 shrink-0" aria-hidden="true" />
            {first} will not have to repeat {possessive(c)} story
          </h3>
          <p className="mt-0.5 text-sm text-forest-deep">This warm handover note travels with the referral. It leaves out private notes.</p>
          <blockquote className="mt-3 rounded-xl border-l-4 border-pistachio-ink/40 bg-white p-4 text-sm leading-relaxed text-forest-deep shadow-card">
            <Quote className="mb-1.5 h-5 w-5 text-pistachio-ink" aria-hidden="true" />
            {note || `Choose a team to see the note ${teamName(staff.team)} will send.`}
          </blockquote>
        </section>
        <div>
          <label htmlFor="ref-reason" className="block text-sm font-semibold text-forest-deep">
            {needsWhy ? `Why does this go ahead without ${first}'s opt-in? (required, logged)` : 'Why are you referring? (required)'}
          </label>
          <textarea
            id="ref-reason"
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="A sentence or two the receiving team will read first"
            className={`${INPUT} mt-1 resize-y`}
          />
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-forest-deep">On what basis are you sharing?</legend>
          <div className="mt-1 space-y-1.5">
            {BASES.map((b) => (
              <label
                key={b.id}
                className={`flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 ${
                  basis === b.id ? 'border-forest bg-white' : 'border-cream-border bg-cream-linen/50 hover:bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="ref-basis"
                  checked={basis === b.id}
                  onChange={() => {
                    setBasis(b.id);
                    clear();
                  }}
                  className="mt-1 h-4 w-4 accent-forest"
                />
                <span className="text-sm">
                  <span className="block font-semibold text-forest-deep">{b.label}</span>
                  <span className="block text-forest-muted">{b.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {!failed && <ActionStatus status={status} />}
      </form>
    </Modal>
  );
};
