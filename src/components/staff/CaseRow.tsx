import React from 'react';
import { AlertTriangle, Clock, Lock } from 'lucide-react';
import { CaseStatus, StudentCase } from '../../types/waypoint';
import { useWaypointStore } from '../../store/useWaypointStore';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { canSeeClosureDetail, dottedInitials, formatShortDate, isOnCase } from './caseShared';
import { initialsOf, teamFullName, teamShortName } from './RoleSwitcher';

interface CaseRowProps {
  studentCase: StudentCase;
  selected: boolean;
  onSelect: (id: string) => void;
}

const MAX_CHIPS = 3;

const STATE_LABEL: Record<CaseStatus, string> = {
  self_guided: 'Self-guided',
  suggested_slot: 'Slot suggested',
  waiting_for_slot: 'Waiting for slot',
  booked: 'Booked',
  immediate_care: 'Same-day follow-up',
  resolved: 'Closed',
};

const formatWait = (createdIso: string, nowIso: string): string => {
  const diffMs = Math.max(0, new Date(nowIso).getTime() - new Date(createdIso).getTime());
  const totalHours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days === 0 && hours === 0) return 'Just now';
  if (days === 0) return `${hours}h`;
  return `${days}d ${hours}h`;
};

const formatDue = (dueIso: string, nowIso: string): { text: string; overdue: boolean } => {
  const diff = new Date(dueIso).getTime() - new Date(nowIso).getTime();
  const overdue = diff < 0;
  const abs = Math.abs(diff);
  const hours = Math.round(abs / 3_600_000);
  const days = Math.floor(hours / 24);
  const span = days >= 1 ? `${days}d` : `${hours}h`;
  if (overdue) return { text: hours < 1 ? 'Overdue' : `Overdue by ${span}`, overdue };
  return { text: hours < 1 ? 'Due now' : `Due in ${span}`, overdue };
};

export const CaseRow: React.FC<CaseRowProps> = ({ studentCase: c, selected, onSelect }) => {
  const { simulatedNow, overlapFlagsByCase, getViewForActiveStaff, activeStaff } = useWaypointStore();

  const view = getViewForActiveStaff(c.id);
  const anyOpen = !!view && Object.values(view.fieldAccess).some(Boolean);
  const onCase = isOnCase(view);
  const flags = overlapFlagsByCase[c.id] ?? [];

  const visibleTeams = c.involvements.filter((i) => i.status !== 'declined');
  const shownTeams = visibleTeams.slice(0, MAX_CHIPS);
  const extraTeams = visibleTeams.slice(MAX_CHIPS);
  // Only the viewer's own team's next step: other teams' steps are not this viewer's business.
  const mine = activeStaff ? visibleTeams.find((i) => i.team === activeStaff.team) : undefined;
  const due = mine?.nextActionDueIso ? formatDue(mine.nextActionDueIso, simulatedNow) : null;
  const firstName = c.name.split(/\s+/)[0];
  const canSeeBooking = !!view?.fieldAccess.bookings;
  const isLead = view?.involvedAs === 'lead';
  // Tier and status text need an open summary or booking field (or the lead seat). Otherwise the row stays neutral.
  const canSeeTierStatus = isLead || !!view?.fieldAccess.bookings || !!view?.fieldAccess.summary;
  const closed = c.status === 'resolved' || !!c.closure;
  const showClosureFollowUp = !!view && !!activeStaff && canSeeClosureDetail(c, view, activeStaff.team);

  const shell = `group relative rounded-2xl border p-3.5 transition motion-reduce:transition-none focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest ${
    selected
      ? 'border-forest bg-white shadow-card ring-1 ring-forest'
      : 'border-cream-border bg-cream/70 hover:border-eucalyptus-input hover:bg-white'
  }`;
  const stretch = "min-w-0 text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none";

  /* Viewer's team is not on this case: initials and one neutral line. No tier, no status, no teams. */
  if (!onCase) {
    const dotted = dottedInitials(c.name);
    return (
      <div className={shell}>
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dashed border-eucalyptus-input bg-cream-linen text-xs font-semibold text-forest-deep"
          >
            {initialsOf(c.name)}
          </span>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              aria-pressed={selected}
              aria-current={selected ? 'true' : undefined}
              className={stretch}
            >
              <span className="block text-sm font-semibold tracking-wide text-forest-deep">{dotted}</span>
              <span className="mt-0.5 flex items-center gap-1.5 text-sm text-forest-muted">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Your team is not on this case
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-eucalyptus-wash text-sm font-semibold text-forest"
        >
          {initialsOf(c.name)}
        </span>
        <div className="min-w-0 flex-1">
          {/* The button's ::after stretches over the whole row, so the row stays clickable without nesting a list in a button. */}
          <button
            type="button"
            onClick={() => onSelect(c.id)}
            aria-pressed={selected}
            aria-current={selected ? 'true' : undefined}
            className={stretch}
          >
            <span className="block truncate text-sm font-semibold text-forest-deep">{c.name}</span>
            {!!view?.fieldAccess.summary && <span className="block truncate text-xs text-forest-muted">{c.year}</span>}
            {canSeeTierStatus && <span className="sr-only">, {c.urgency} urgency</span>}
          </button>

          {canSeeTierStatus ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <UrgencyBadge urgency={c.urgency} context="staff" />
              <span className="text-xs font-semibold text-forest-deep">{STATE_LABEL[c.status]}</span>
            </div>
          ) : (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-forest-muted">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {anyOpen
                ? 'Your team is on this case'
                : `Limited view: ${firstName} has not shared details with your team`}
            </p>
          )}

          <div className="mt-2 flex items-start justify-between gap-3 border-t border-cream-border pt-2 text-sm">
            {closed ? (
              <p className="text-forest-deep">
                <span className="font-semibold">Closed{c.closure ? ` ${formatShortDate(c.closure.closedAt)}` : ''}</span>
                {showClosureFollowUp && c.closure?.followUpDueIso && (
                  <span className="text-forest-muted"> · Follow-up {formatShortDate(c.closure.followUpDueIso)}</span>
                )}
              </p>
            ) : mine?.nextAction ? (
              <>
                <p className="min-w-0 flex-1 text-forest-deep">
                  <span className="font-semibold">Next: </span>
                  {mine.nextAction}
                </p>
                {due && (
                  <p
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold ${
                      due.overdue ? 'text-terracotta-ink' : 'text-forest-muted'
                    }`}
                  >
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {due.text}
                  </p>
                )}
              </>
            ) : !anyOpen ? (
              <p className="flex items-start gap-1.5 text-forest-muted">Your team is on this case</p>
            ) : (
              <p className="text-forest-muted">No next step set</p>
            )}
          </div>
          {anyOpen && !closed && visibleTeams.length > 0 && (
            <ul aria-label={`Care team for ${firstName}`} className="mt-2.5 flex flex-wrap gap-1.5">
              {shownTeams.map((i) => {
                const isLead = i.role === 'lead';
                return (
                  <li
                    key={i.team}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${
                      isLead
                        ? 'border-forest bg-forest text-cream'
                        : i.status === 'invited'
                          ? 'border-dashed border-forest-muted bg-white text-forest-muted'
                          : 'border-eucalyptus-input bg-eucalyptus-wash text-forest-deep'
                    }`}
                  >
                    <span className="sr-only">{teamFullName(i.team)}</span>
                    <span aria-hidden="true">{teamShortName(i.team)}</span>
                    {isLead && <span className="font-medium opacity-90">· Lead</span>}
                    {i.status === 'invited' && <span className="font-medium">· Invited</span>}
                  </li>
                );
              })}
              {extraTeams.length > 0 && (
                <li
                  title={extraTeams.map((i) => teamFullName(i.team)).join(', ')}
                  className="inline-flex items-center rounded-full border border-cream-border bg-white px-2 py-0.5 text-xs font-semibold text-forest-deep"
                >
                  <span aria-hidden="true">+{extraTeams.length}</span>
                  <span className="sr-only">
                    and {extraTeams.length} more: {extraTeams.map((i) => teamFullName(i.team)).join(', ')}
                  </span>
                </li>
              )}
            </ul>
          )}

          {anyOpen && !closed && (
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-forest-muted">
              <span className="tabular-nums">Waiting {formatWait(c.createdAt, simulatedNow)}</span>
              {canSeeBooking && (c.booking || c.suggestedSlot) && (
                <span className="truncate">
                  · {c.booking ? `Booked: ${c.booking.slotLabel}` : `Suggested: ${c.suggestedSlot!.slotLabel}`}
                </span>
              )}
              {flags.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-butter-wash px-2 py-0.5 font-semibold text-butter-ink">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Overlap
                  <span className="sr-only">: {flags.map((f) => f.message).join(' ')}</span>
                </span>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
