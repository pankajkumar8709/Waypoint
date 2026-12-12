import React, { useState } from 'react';
import { AlertTriangle, Check, Clock, Crown, Info, Lock, Pencil, Quote, Send, UserPlus, Users } from 'lucide-react';
import { CaseInvolvement, DepartmentId, OverlapFlag, Referral, StaffCaseView, StaffUser, StudentCase } from '../../types/waypoint';
import type { ActionResult } from '../../store/useWaypointStore';
import { shiftDays } from '../../store/helpers';
import { canReadHandoverNote } from '../../engine/careTeam';
import {
  ActionStatus,
  BTN_PRIMARY,
  BTN_QUIET,
  BTN_SECONDARY,
  CARD,
  H3,
  INPUT,
  dueLabel,
  firstNameOf,
  initials,
  leadWithdrawnNote,
  teamName,
  teamShort,
  useActionStatus,
  visualFor,
} from './caseShared';

interface Props {
  c: StudentCase;
  view: StaffCaseView;
  staff: StaffUser;
  referrals: Referral[];
  flags: OverlapFlag[];
  simulatedNow: string;
  canRefer: boolean;
  onRefer: () => void;
  transferLead: (caseId: string, toTeam: DepartmentId) => ActionResult;
  respondToReferral: (id: string, decision: 'accept' | 'decline', reason?: string) => ActionResult;
  setInvolvementNextAction: (caseId: string, team: DepartmentId, nextAction: string, dueIso: string) => ActionResult;
}

const STATUS: Record<CaseInvolvement['status'], { label: string; cls: string }> = {
  invited: { label: 'Invited, awaiting reply', cls: 'border-butter-border bg-butter-wash text-butter-ink' },
  active: { label: 'Active', cls: 'border-pistachio bg-pistachio-wash text-pistachio-ink' },
  completed: { label: 'Finished', cls: 'border-cream-border bg-cream-linen text-forest-deep' },
  declined: { label: 'Declined', cls: 'border-rose-border bg-rose-wash text-rose-ink' },
};

const DUE_CHOICES = [
  { days: 0, label: 'Today' },
  { days: 1, label: 'Tomorrow' },
  { days: 2, label: 'In 2 days' },
  { days: 3, label: 'In 3 days' },
  { days: 7, label: 'In a week' },
];

/* ---------- one team row ---------- */

const MemberRow: React.FC<{
  i: CaseInvolvement;
  mine: boolean;
  /** Other teams' free-text next steps are shown only to staff with an open field, the lead, or the team itself. */
  showDetail: boolean;
  c: StudentCase;
  simulatedNow: string;
  setInvolvementNextAction: Props['setInvolvementNextAction'];
}> = ({ i, mine, showDetail, c, simulatedNow, setInvolvementNextAction }) => {
  const v = visualFor(i.team);
  const st =
    i.status === 'declined' && i.declinedBy === 'student'
      ? { label: "Not involved, at the student's request", cls: STATUS.declined.cls }
      : STATUS[i.status];
  const due = i.nextAction && i.nextActionDueIso ? dueLabel(i.nextActionDueIso, simulatedNow) : null;
  const overdue = !!due?.overdue && (i.status === 'active' || i.status === 'invited');
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(i.nextAction ?? '');
  const [days, setDays] = useState(2);
  const [status, report] = useActionStatus();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const res = report(setInvolvementNextAction(c.id, i.team, text, shiftDays(simulatedNow, days)));
    if (res.ok) setEditing(false);
  };

  return (
    <li className="rounded-xl border border-cream-border bg-white p-3">
      <div className="flex items-start gap-2.5">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${v.marker}`} aria-hidden="true">
          {initials(i.staffName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-forest-deep">
            <v.Icon className={`h-4 w-4 shrink-0 ${v.chip.split(' ')[1]}`} aria-hidden="true" />
            {teamName(i.team)}
            {i.role === 'lead' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-butter-border bg-butter-wash px-2 py-0.5 text-xs font-semibold text-butter-ink">
                <Crown className="h-3 w-3" aria-hidden="true" />
                Lead
              </span>
            )}
          </p>
          <p className="text-sm text-forest-muted">
            {i.staffName} · {i.role === 'lead' ? 'Leading' : 'Contributing'}
          </p>
          <span className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
          {i.role === 'lead' && leadWithdrawnNote(c) && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-forest-deep">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-muted" aria-hidden="true" />
              {leadWithdrawnNote(c)}
            </p>
          )}
        </div>
      </div>

      {showDetail && (i.nextAction || (mine && i.status === 'active')) && (
        <div className={`mt-2 rounded-lg px-2.5 py-2 text-sm ${overdue ? 'border border-terracotta-border bg-terracotta-wash text-terracotta-ink' : 'bg-cream-linen text-forest-deep'}`}>
          {i.nextAction ? (
            <>
              <p className="flex items-start gap-1.5">
                {overdue ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                <span>
                  <span className="font-semibold">Next: </span>
                  {i.nextAction}
                </span>
              </p>
              {due && <p className="mt-0.5 pl-[1.375rem] text-xs font-semibold">{due.text}</p>}
            </>
          ) : (
            <p className="text-forest-muted">No next step set yet.</p>
          )}
          {mine && i.status === 'active' && !editing && (
            <button type="button" onClick={() => setEditing(true)} className={`${BTN_QUIET} -ml-2 mt-1 min-h-[44px] text-sm`}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {i.nextAction ? 'Change next step' : 'Set next step'}
            </button>
          )}
        </div>
      )}

      {editing && (
        <form onSubmit={save} className="mt-2 space-y-2">
          <label htmlFor={`next-${i.team}`} className="block text-xs font-semibold text-forest-muted">
            Next step for {teamShort(i.team)}
          </label>
          <input id={`next-${i.team}`} value={text} onChange={(e) => setText(e.target.value)} className={INPUT} />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={`due-${i.team}`} className="sr-only">
              Due
            </label>
            <select id={`due-${i.team}`} value={days} onChange={(e) => setDays(Number(e.target.value))} className={`${INPUT} min-h-[44px] w-auto`}>
              {DUE_CHOICES.map((d) => (
                <option key={d.days} value={d.days}>
                  {d.label}
                </option>
              ))}
            </select>
            <button type="submit" disabled={!text.trim()} className={BTN_PRIMARY}>
              Save
            </button>
            <button type="button" onClick={() => setEditing(false)} className={BTN_QUIET}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <ActionStatus status={status} className="mt-2 empty:hidden" />
    </li>
  );
};

/* ---------- pending referral ---------- */

const PendingReferral: React.FC<{
  r: Referral;
  c: StudentCase;
  staff: StaffUser;
  simulatedNow: string;
  showDetail: boolean;
  respondToReferral: Props['respondToReferral'];
}> = ({ r, c, staff, simulatedNow, showDetail, respondToReferral }) => {
  const first = firstNameOf(c.name);
  const canRespond = staff.team === r.toTeam;
  const canReadNote = canReadHandoverNote(c, r, staff, simulatedNow);
  const showReason = showDetail || staff.team === r.toTeam || staff.team === r.fromTeam;
  const [declining, setDeclining] = useState(false);
  const [why, setWhy] = useState('');
  const [status, report] = useActionStatus();

  return (
    <li className="rounded-xl border border-butter-border bg-butter-wash p-3 text-butter-ink">
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <Send className="h-4 w-4" aria-hidden="true" />
        {teamShort(r.fromTeam)} asked {teamShort(r.toTeam)} to help
      </p>
      {showReason && <p className="mt-0.5 text-sm">{r.reason}</p>}
      {canReadNote ? (
        <blockquote className="mt-2 rounded-lg border-l-4 border-butter-border bg-white p-2.5 text-sm leading-relaxed text-forest-deep">
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-butter-ink">
            <Quote className="h-3 w-3" aria-hidden="true" />
            Handover note, so {first} does not retell it
          </span>
          {r.handoverNote}
        </blockquote>
      ) : (
        <p className="mt-1 flex items-center gap-1.5 text-sm">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          The handover note is private to the teams involved.
        </p>
      )}
      {canRespond && !declining && (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={BTN_PRIMARY} onClick={() => report(respondToReferral(r.id, 'accept'))}>
            <Check className="h-4 w-4" aria-hidden="true" />
            Accept and join the case
          </button>
          <button type="button" className={BTN_SECONDARY} onClick={() => setDeclining(true)}>
            Cannot take this
          </button>
        </div>
      )}
      {canRespond && declining && (
        <form
          className="mt-2 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const res = report(respondToReferral(r.id, 'decline', why));
            if (res.ok) setDeclining(false);
          }}
        >
          <label htmlFor={`decline-${r.id}`} className="block text-xs font-semibold">
            Briefly, why? (so {teamShort(r.fromTeam)} can try another route)
          </label>
          <textarea id={`decline-${r.id}`} rows={2} value={why} onChange={(e) => setWhy(e.target.value)} className={INPUT} />
          <div className="flex gap-2">
            <button type="submit" disabled={!why.trim()} className={BTN_PRIMARY}>
              Send reply
            </button>
            <button type="button" className={BTN_QUIET} onClick={() => setDeclining(false)}>
              Back
            </button>
          </div>
        </form>
      )}
      <ActionStatus status={status} className="mt-2" />
    </li>
  );
};

/* ---------- panel ---------- */

export const CareTeamPanel: React.FC<Props> = (props) => {
  const { c, view, staff, referrals, flags, simulatedNow, canRefer, onRefer, transferLead, respondToReferral, setInvolvementNextAction } = props;
  const first = firstNameOf(c.name);
  const [status, report] = useActionStatus();
  const canSee = view.involvedAs !== 'none' || view.emergencyAccessActive;
  const lead = c.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
  const iAmLead = !!lead && lead.team === staff.team;
  const hasOpenField = Object.values(view.fieldAccess).some(Boolean);
  const showDetail = hasOpenField || iAmLead;
  // No open field and not the lead: only the viewer's own referrals, and no teams that stepped back (they reveal what was considered).
  const restricted = !showDetail;
  const pending = referrals.filter(
    (r) => r.caseId === c.id && r.status === 'pending' && (!restricted || r.fromTeam === staff.team || r.toTeam === staff.team),
  );
  const allMembers = [...c.involvements].sort((a, b) => (a.role === 'lead' ? -1 : 0) - (b.role === 'lead' ? -1 : 0));
  const members = restricted ? allMembers.filter((i) => i.status !== 'declined') : allMembers;
  const omittedCount = allMembers.length - members.length;

  const leadCandidates = (f: OverlapFlag): DepartmentId[] =>
    f.teams.filter((t) => t !== lead?.team && c.involvements.some((i) => i.team === t && i.status === 'active'));

  return (
    <section aria-labelledby={`team-h-${c.id}`} className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`team-h-${c.id}`} className={`${H3} flex items-center gap-2`}>
          <Users className="h-5 w-5 text-forest" aria-hidden="true" />
          Care team
        </h3>
        <button type="button" onClick={onRefer} disabled={!canRefer} className={BTN_SECONDARY}>
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Refer to another team
        </button>
      </div>
      {!canRefer && (
        <p className="mt-1 text-sm text-forest-muted">
          {c.status === 'resolved' ? 'This case is closed.' : `Only active members of ${first}'s care team can refer on.`}
        </p>
      )}

      {canSee && showDetail && flags.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label="Things to look at">
          {flags.map((f) => {
            const candidates = leadCandidates(f);
            const isDup = f.id.includes(':dup:');
            return (
              <li key={f.id} className="rounded-xl border border-butter-border bg-butter-wash p-3 text-butter-ink">
                <p className="flex items-start gap-1.5 text-sm font-semibold">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  {f.message}
                </p>
                <p className="mt-1 text-sm">{f.suggestion}</p>
                {isDup && candidates.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {candidates.map((t) => (
                      <button
                        key={t}
                        type="button"
                        disabled={!iAmLead}
                        onClick={() => report(transferLead(c.id, t))}
                        className={BTN_SECONDARY}
                      >
                        Let {teamShort(t)} lead
                      </button>
                    ))}
                  </div>
                )}
                {isDup && candidates.length > 0 && !iAmLead && lead && (
                  <p className="mt-1 text-xs">Only the lead team ({teamShort(lead.team)}) can hand over the lead.</p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canSee && pending.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label="Referrals waiting for a reply">
          {pending.map((r) => (
            <PendingReferral key={r.id} r={r} c={c} staff={staff} simulatedNow={simulatedNow} showDetail={showDetail} respondToReferral={respondToReferral} />
          ))}
        </ul>
      )}

      {canSee && (
        <p className="mt-3 text-xs text-forest-muted">Teams involved are visible to everyone on the care team.</p>
      )}
      {canSee && !showDetail && (
        <p className="mt-1 flex items-center gap-1.5 text-sm text-forest-muted">
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {first} has not shared anything with your team, so other teams' next steps are hidden.
        </p>
      )}
      {canSee ? (
        <ul className="mt-2 space-y-2">
          {members.map((i) => (
            <MemberRow key={i.team} i={i} mine={i.team === staff.team} showDetail={showDetail || i.team === staff.team} c={c} simulatedNow={simulatedNow} setInvolvementNextAction={setInvolvementNextAction} />
          ))}
          {omittedCount > 0 && (
            <li className="rounded-xl border border-dashed border-cream-border p-3 text-sm text-forest-muted">Other teams are not involved</li>
          )}
        </ul>
      ) : (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-dashed border-cream-border p-3 text-sm text-forest-muted">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Who else is helping {first} is only shown to teams who are part of the case.
        </p>
      )}
      <ActionStatus status={status} className="mt-2" />
    </section>
  );
};
