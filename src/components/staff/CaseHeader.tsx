import React from 'react';
import { CheckCircle2, ClipboardCheck, Crown, Info, Lock, Sparkles } from 'lucide-react';
import { CaseStatus, StaffCaseView, StudentCase } from '../../types/waypoint';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { BTN_SECONDARY, firstNameOf, initials, leadWithdrawnNote, teamName, teamShort, visualFor } from './caseShared';

const MAX_AVATARS = 4;

const STATUS_LABEL: Record<CaseStatus, string> = {
  self_guided: 'Self-guided support',
  suggested_slot: 'Appointment suggested',
  waiting_for_slot: 'Waiting for an appointment',
  booked: 'Appointment booked',
  immediate_care: 'Same-day follow-up',
  resolved: 'Closed',
};

interface Props {
  c: StudentCase;
  view: StaffCaseView;
  /** Accepted referrals on this case that carried a handover note. */
  retellsAvoided: number;
  onConfirmSevere: () => void;
}

/** Compact case header. Viewers with no open field and no seat on the care team get name, urgency and one plain line. */
export const CaseHeader: React.FC<Props> = ({ c, view, retellsAvoided, onConfirmSevere }) => {
  const first = firstNameOf(c.name);
  const closed = c.status === 'resolved' || !!c.closure;
  const anyOpen = Object.values(view.fieldAccess).some(Boolean);
  const onTeam = view.involvedAs !== 'none';
  const canSeeTeam = onTeam || view.emergencyAccessActive;
  const isLead = view.involvedAs === 'lead';
  // Minimum necessary: a viewer with no open field who is not the lead sees the name and one neutral line.
  const restricted = !anyOpen && !isLead;
  // Tier and status text need an open summary or booking field (or the lead seat).
  const showDetails = isLead || !!view.fieldAccess.bookings || !!view.fieldAccess.summary;
  const showProfile = isLead || !!view.fieldAccess.summary;
  const lead = c.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
  const team = c.involvements.filter((i) => i.status !== 'declined');
  const shownTeam = team.slice(0, MAX_AVATARS);
  const hiddenTeam = team.slice(MAX_AVATARS);
  const withdrawnNote = canSeeTeam ? leadWithdrawnNote(c) : null;

  return (
    <header className="rounded-2xl border border-cream-border bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="font-serif text-xl font-semibold leading-tight text-forest-deep">{c.name}</h2>
            {showDetails && <UrgencyBadge urgency={c.urgency} context="staff" />}
            {showDetails && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  closed
                    ? 'border-cream-border bg-cream-linen text-forest-deep'
                    : 'border-eucalyptus bg-eucalyptus-wash text-forest-deep'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${closed ? 'bg-forest-subtle' : 'bg-forest'}`} aria-hidden="true" />
                {closed ? 'Closed' : 'Open'} · {STATUS_LABEL[c.status]}
              </span>
            )}
          </div>
          {showProfile && (
            <p className="text-sm text-forest-muted">
              {c.year} · {c.program}
              {c.pronouns ? ` · ${c.pronouns}` : ''}
            </p>
          )}
          {restricted && (
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-forest-muted">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Limited view: {first} has not shared details with your team
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isLead && c.urgency === 'severe' && c.booking && !c.booking.humanConfirmedByStaff && !closed && (
            <button type="button" onClick={onConfirmSevere} className={`${BTN_SECONDARY} !min-h-[40px] !py-1.5`}>
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Confirm same-day follow-up
            </button>
          )}
          {showDetails && c.booking?.humanConfirmedByStaff && (
            <span className="inline-flex items-center gap-1 rounded-full border border-pistachio bg-pistachio-wash px-3 py-1 text-xs font-semibold text-pistachio-ink">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Follow-up confirmed by {c.booking.humanConfirmedByName}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-cream-border bg-cream-linen/60 px-4 py-2 sm:px-5">
        {canSeeTeam ? (
          <>
            {restricted && onTeam && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-forest-deep">Your team is on this case</p>
            )}
            <dl className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <dt className="text-xs font-semibold text-forest-muted">Lead</dt>
                <dd className="flex items-center gap-1.5 font-semibold text-forest-deep">
                  <Crown className="h-3.5 w-3.5 text-butter-ink" aria-hidden="true" />
                  {lead ? `${teamName(lead.team)}, ${lead.staffName}` : 'No lead named yet'}
                </dd>
                {withdrawnNote && (
                  <dd className="inline-flex items-center gap-1.5 rounded-full border border-cream-border bg-white px-2.5 py-0.5 text-xs font-medium text-forest-deep">
                    <Info className="h-3.5 w-3.5 shrink-0 text-forest-muted" aria-hidden="true" />
                    {withdrawnNote}
                  </dd>
                )}
              </div>
            </dl>

            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold text-forest-muted" id={`team-${c.id}`}>
                Care team
              </p>
              <ul className="flex items-center pl-2" aria-labelledby={`team-${c.id}`}>
                {shownTeam.map((i) => {
                  const v = visualFor(i.team);
                  return (
                    <li key={i.team} className="-ml-2">
                      <span
                        title={`${i.staffName}, ${teamShort(i.team)}${i.role === 'lead' ? ' (lead)' : ''}`}
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold leading-none tracking-tight ring-2 ring-white ${v.marker}`}
                      >
                        <span aria-hidden="true">{initials(i.staffName)}</span>
                        {i.role === 'lead' && (
                          <Crown
                            className="absolute -right-1 -top-1.5 h-3.5 w-3.5 rounded-full bg-white p-px text-butter-ink"
                            aria-hidden="true"
                          />
                        )}
                        <span className="sr-only">
                          {i.staffName}, {teamShort(i.team)}, {i.role === 'lead' ? 'lead' : 'contributing'}, {i.status}
                        </span>
                      </span>
                    </li>
                  );
                })}
                {hiddenTeam.length > 0 && (
                  <li className="-ml-2">
                    <span
                      title={hiddenTeam.map((i) => `${i.staffName}, ${teamShort(i.team)}`).join('; ')}
                      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-cream-border bg-cream-linen text-xs font-bold leading-none text-forest-deep ring-2 ring-white"
                    >
                      <span aria-hidden="true">+{hiddenTeam.length}</span>
                      <span className="sr-only">
                        and {hiddenTeam.length} more: {hiddenTeam.map((i) => `${i.staffName}, ${teamShort(i.team)}`).join('; ')}
                      </span>
                    </span>
                  </li>
                )}
              </ul>
            </div>
          </>
        ) : (
          <p className="flex items-center gap-1.5 text-sm text-forest-muted">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Your team is not on this case.
          </p>
        )}

        {(anyOpen || isLead) && (
          <div
            className={`ml-auto inline-flex items-center gap-2 rounded-xl border px-2.5 py-1 ${
              retellsAvoided > 0
                ? 'border-pistachio bg-pistachio-wash text-pistachio-ink'
                : 'border-cream-border bg-white text-forest-muted'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-xs leading-tight">
              <strong className="font-semibold">Story told once:</strong>{' '}
              {retellsAvoided === 0
                ? 'no handovers yet'
                : `${first} has not had to retell it · ${retellsAvoided} ${retellsAvoided === 1 ? 'handover' : 'handovers'} with a note`}
            </span>
          </div>
        )}
      </div>
    </header>
  );
};
