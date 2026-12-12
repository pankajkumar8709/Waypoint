import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowDownUp,
  CalendarCheck,
  CheckCircle2,
  FilePlus2,
  HeartPulse,
  KeyRound,
  ListChecks,
  Lock,
  LucideIcon,
  PhoneOutgoing,
  Quote,
  Send,
  ShieldCheck,
  StickyNote,
  XCircle,
} from 'lucide-react';
import { DepartmentId, Referral, StaffCaseView, StaffUser, StudentCase, TimelineEvent, TimelineKind } from '../../types/waypoint';
import type { ActionResult } from '../../store/useWaypointStore';
import { canReadHandoverNote } from '../../engine/careTeam';
import {
  ActionStatus,
  BTN_PRIMARY,
  CARD,
  FOCUS,
  H3,
  INPUT,
  TeamChip,
  possessive,
  dayDiff,
  firstNameOf,
  hasOpenField,
  formatShortDate,
  formatTime,
  relativeDay,
  teamName,
  teamShort,
  useActionStatus,
  visualFor,
} from './caseShared';

const KIND: Record<TimelineKind, { label: string; Icon: LucideIcon }> = {
  intake: { label: 'Check-in', Icon: FilePlus2 },
  referral: { label: 'Referral', Icon: Send },
  referral_accepted: { label: 'Referral accepted', Icon: CheckCircle2 },
  referral_declined: { label: 'Referral declined', Icon: XCircle },
  note: { label: 'Note', Icon: StickyNote },
  outreach: { label: 'Contact', Icon: PhoneOutgoing },
  appointment: { label: 'Appointment', Icon: CalendarCheck },
  action: { label: 'Action', Icon: ListChecks },
  consent: { label: 'Consent', Icon: ShieldCheck },
  check_in: { label: 'Check-in', Icon: HeartPulse },
  access: { label: 'Access', Icon: KeyRound },
  closure: { label: 'Closed', Icon: Archive },
};

const HANDOVER_KINDS = new Set<TimelineKind>(['referral', 'referral_accepted', 'referral_declined']);
const CHANNELS = ['Phone call', 'Email', 'Text message', 'In person', 'App message'];

type Filter = 'all' | 'handovers' | DepartmentId;

interface Props {
  c: StudentCase;
  view: StaffCaseView;
  staff: StaffUser;
  referrals: Referral[];
  simulatedNow: string;
  canWrite: boolean;
  /** Why the composer is disabled (shown when canWrite is false). */
  writeBlockedReason: string;
  addTimelineNote: (caseId: string, text: string, sensitivity: 'shared' | 'restricted', studentVisible: boolean) => ActionResult;
  logOutreach: (caseId: string, channel: string, text: string) => ActionResult;
}

/* ---------- composer ---------- */

const Composer: React.FC<Pick<Props, 'c' | 'staff' | 'canWrite' | 'writeBlockedReason' | 'addTimelineNote' | 'logOutreach'>> = ({
  c,
  staff,
  canWrite,
  writeBlockedReason,
  addTimelineNote,
  logOutreach,
}) => {
  const first = firstNameOf(c.name);
  const [mode, setMode] = useState<'note' | 'outreach'>('note');
  const [text, setText] = useState('');
  const [sensitivity, setSensitivity] = useState<'shared' | 'restricted'>('shared');
  const [studentVisible, setStudentVisible] = useState(true);
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [status, report] = useActionStatus();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res =
      mode === 'note'
        ? addTimelineNote(c.id, text, sensitivity, sensitivity === 'restricted' ? false : studentVisible)
        : logOutreach(c.id, channel, text);
    report(res);
    if (res.ok) setText('');
  };

  const tabClass = (active: boolean) =>
    `min-h-[44px] flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${FOCUS} ${
      active ? 'bg-white text-forest-deep shadow-card' : 'text-forest-muted hover:text-forest-deep'
    }`;

  return (
    <form onSubmit={submit} className="rounded-2xl border border-cream-border bg-cream-linen/70 p-3 sm:p-4" aria-label="Add to the timeline">
      <div role="group" aria-label="What to add" className="flex gap-1 rounded-xl bg-cream-border/50 p-1 sm:max-w-sm">
        <button type="button" aria-pressed={mode === 'note'} onClick={() => setMode('note')} className={tabClass(mode === 'note')} disabled={!canWrite}>
          Add a note
        </button>
        <button type="button" aria-pressed={mode === 'outreach'} onClick={() => setMode('outreach')} className={tabClass(mode === 'outreach')} disabled={!canWrite}>
          Log contact
        </button>
      </div>

      {!canWrite && (
        <p className="mt-3 flex items-start gap-2 text-sm text-forest-deep">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {writeBlockedReason}
        </p>
      )}

      <div className="mt-3">
        <label htmlFor={`composer-${c.id}`} className="sr-only">
          {mode === 'note' ? 'Note' : `What happened when you contacted ${first}`}
        </label>
        <textarea
          id={`composer-${c.id}`}
          rows={2}
          value={text}
          disabled={!canWrite}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            mode === 'note'
              ? `What should the next person know about ${first}?`
              : `What happened? Others will see it, so ${first} is not asked the same thing twice.`
          }
          className={`${INPUT} resize-y disabled:bg-cream-linen`}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        {mode === 'note' ? (
          <fieldset disabled={!canWrite} className="min-w-0 space-y-1">
            <legend className="sr-only">Who can read this note</legend>
            <label className="flex min-h-[32px] items-center gap-2 text-sm text-forest-deep">
              <input type="radio" name={`vis-${c.id}`} checked={sensitivity === 'shared'} onChange={() => setSensitivity('shared')} className="h-4 w-4 accent-forest" />
              Shared with the care team
            </label>
            <label className="flex min-h-[32px] items-center gap-2 text-sm text-forest-deep">
              <input type="radio" name={`vis-${c.id}`} checked={sensitivity === 'restricted'} onChange={() => setSensitivity('restricted')} className="h-4 w-4 accent-forest" />
              Private to {teamShort(staff.team)}
            </label>
            <label className={`flex min-h-[32px] items-center gap-2 text-sm ${sensitivity === 'restricted' ? 'text-forest-muted' : 'text-forest-deep'}`}>
              <input
                type="checkbox"
                checked={sensitivity === 'shared' && studentVisible}
                disabled={sensitivity === 'restricted'}
                onChange={(e) => setStudentVisible(e.target.checked)}
                className="h-4 w-4 accent-forest"
              />
              Visible to {first}
              {sensitivity === 'restricted' && <span className="text-xs">(private notes stay private)</span>}
            </label>
          </fieldset>
        ) : (
          <div>
            <label htmlFor={`channel-${c.id}`} className="block text-xs font-semibold text-forest-muted">
              How did you reach {first}?
            </label>
            <select id={`channel-${c.id}`} value={channel} disabled={!canWrite} onChange={(e) => setChannel(e.target.value)} className={`${INPUT} mt-1 min-h-[44px] sm:w-auto`}>
              {CHANNELS.map((ch) => (
                <option key={ch}>{ch}</option>
              ))}
            </select>
          </div>
        )}
        <button type="submit" disabled={!canWrite || !text.trim()} className={BTN_PRIMARY}>
          {mode === 'note' ? 'Add to timeline' : 'Log contact'}
        </button>
      </div>
      <ActionStatus status={status} className="mt-2" />
    </form>
  );
};

/* ---------- feed ---------- */

function actorLabel(e: TimelineEvent, first: string, own: string): string {
  if (e.team === 'student') return `${first}, in ${own} Passport`;
  if (e.team === 'system') return 'Waypoint';
  return `${teamName(e.team)} · ${e.actorName}`;
}

export const CaseTimeline: React.FC<Props> = (props) => {
  const { c, view, staff, referrals, simulatedNow } = props;
  const first = firstNameOf(c.name);
  const [filter, setFilter] = useState<Filter>('all');
  const [oldestFirst, setOldestFirst] = useState(false);

  // No open field and not the lead: referral events between other teams reveal which support was considered, so they are left out.
  const visibleTimeline = useMemo(() => {
    if (hasOpenField(view) || view.involvedAs === 'lead') return view.visibleTimeline;
    const mine = staff.team;
    const mineNames = [teamName(mine), teamShort(mine)].map((n) => n.toLowerCase());
    return view.visibleTimeline.filter((e) => {
      if (!HANDOVER_KINDS.has(e.kind)) return true;
      if (e.team === mine) return true;
      const text = ` ${e.detail ?? ''}`.toLowerCase();
      if (mineNames.some((n) => text.includes(n))) return true;
      // A reply from the receiving team to a referral this team sent.
      return referrals.some((r) => r.caseId === c.id && r.fromTeam === mine && r.toTeam === e.team);
    });
  }, [view, staff.team, referrals, c.id]);

  const teamsPresent = useMemo(() => {
    const set = new Set<DepartmentId>();
    visibleTimeline.forEach((e) => {
      if (e.team !== 'student' && e.team !== 'system') set.add(e.team);
    });
    return Array.from(set);
  }, [visibleTimeline]);

  const events = useMemo(() => {
    const list = visibleTimeline.filter((e) =>
      filter === 'all' ? true : filter === 'handovers' ? HANDOVER_KINDS.has(e.kind) : e.team === filter
    );
    const sorted = [...list].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    return oldestFirst ? sorted : sorted.reverse();
  }, [visibleTimeline, filter, oldestFirst]);

  const groups = useMemo(() => {
    const out: { key: string; label: string; items: TimelineEvent[] }[] = [];
    for (const e of events) {
      const d = dayDiff(e.timestamp, simulatedNow);
      const key = String(d);
      const last = out[out.length - 1];
      if (last && last.key === key) {
        last.items.push(e);
      } else {
        const rel = relativeDay(e.timestamp, simulatedNow);
        const label = rel === formatShortDate(e.timestamp) ? rel : `${rel} · ${formatShortDate(e.timestamp)}`;
        out.push({ key, label, items: [e] });
      }
    }
    return out;
  }, [events, simulatedNow]);

  /**
   * The referral behind a 'referral' event. Matches on sending team, then on the receiving team named in the
   * event text, then takes the nearest timestamp. Without a named receiver the match must be within an hour.
   */
  const noteFor = (e: TimelineEvent): Referral | undefined => {
    if (e.kind !== 'referral' || e.team === 'student' || e.team === 'system') return undefined;
    const text = `${e.title} ${e.detail ?? ''}`.toLowerCase();
    const et = Date.parse(e.timestamp);
    let best: { r: Referral; named: boolean; gap: number } | undefined;
    for (const r of referrals) {
      if (r.caseId !== c.id || r.fromTeam !== e.team) continue;
      const named = text.includes(teamName(r.toTeam).toLowerCase()) || text.includes(teamShort(r.toTeam).toLowerCase());
      const gap = Math.abs(Date.parse(r.createdAt) - et);
      if (!named && gap > 3_600_000) continue;
      if (!best || (named && !best.named) || (named === best.named && gap < best.gap)) best = { r, named, gap };
    }
    return best?.r;
  };
  const chip = (id: Filter, label: React.ReactNode) => (
    <button
      key={id}
      type="button"
      aria-pressed={filter === id}
      onClick={() => setFilter(id)}
      className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${FOCUS} ${
        filter === id ? 'border-forest bg-forest text-cream' : 'border-eucalyptus-input bg-white text-forest-deep hover:bg-eucalyptus-wash'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section aria-labelledby={`timeline-${c.id}`} className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 id={`timeline-${c.id}`} className={H3}>
            One timeline, every team
          </h3>
          <p className="text-sm text-forest-muted">Everything {first} has told us, once, in the order it happened.</p>
        </div>
        <button
          type="button"
          aria-pressed={oldestFirst}
          onClick={() => setOldestFirst((v) => !v)}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold ${FOCUS} ${
            oldestFirst ? 'border-forest bg-eucalyptus-wash text-forest-deep' : 'border-eucalyptus-input bg-white text-forest-deep hover:bg-eucalyptus-wash'
          }`}
        >
          <ArrowDownUp className="h-4 w-4" aria-hidden="true" />
          Oldest first
        </button>
      </div>

      <div className="mt-4">
        <Composer {...props} />
      </div>

      <div role="group" aria-label="Filter the timeline" className="mt-4 flex flex-wrap gap-1.5">
        {chip('all', 'All')}
        {chip('handovers', <><Send className="h-3.5 w-3.5" aria-hidden="true" />Referrals &amp; handovers</>)}
        {teamsPresent.map((t) => {
          const V = visualFor(t);
          return chip(t, <><V.Icon className="h-3.5 w-3.5" aria-hidden="true" />{teamShort(t)}</>);
        })}
      </div>

      {groups.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-cream-border p-6 text-center text-sm text-forest-muted">
          Nothing here yet for this filter.
        </p>
      ) : (
        <div className="mt-5 space-y-5">
          {groups.map((g) => (
            <div key={g.key}>
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-forest-muted">{g.label}</h4>
              <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[17px] before:top-2 before:w-px before:bg-cream-border">
                {g.items.map((e) => {
                  const v = visualFor(e.team);
                  const k = KIND[e.kind];
                  const ref = noteFor(e);
                  const isStudent = e.team === 'student' || e.kind === 'consent';
                  const restricted = e.sensitivity === 'restricted';
                  return (
                    <li key={e.id} className="relative flex gap-3">
                      <span
                        className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${v.marker} ${isStudent ? 'border-dashed' : ''}`}
                        aria-hidden="true"
                      >
                        <v.Icon className="h-4 w-4" />
                      </span>
                      <article
                        className={`min-w-0 flex-1 rounded-xl border p-3 ${
                          restricted ? 'border-forest-muted/40 bg-cream-linen' : isStudent ? 'border-lavender-border bg-lavender-wash/50' : 'border-cream-border bg-white'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-muted">
                            <k.Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            {k.label}
                          </span>
                          <span className="text-xs text-forest-muted">
                            <time dateTime={e.timestamp}>{formatTime(e.timestamp)}</time>
                          </span>
                          {restricted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-forest-muted/50 bg-white px-2 py-0.5 text-xs font-semibold text-forest-deep">
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              Private to {e.team === 'student' || e.team === 'system' ? 'author' : teamShort(e.team)}
                            </span>
                          )}
                          {isStudent && (
                            <span className="rounded-full border border-lavender-border bg-white px-2 py-0.5 text-xs font-semibold text-lavender-ink">
                              {first}'s choice
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-forest-deep">{e.title}</p>
                        {e.detail && <p className="mt-0.5 text-sm leading-relaxed text-forest-deep">{e.detail}</p>}
                        {ref && ref.handoverNote && canReadHandoverNote(c, ref, staff, simulatedNow) && (
                          <blockquote className="mt-2 rounded-lg border-l-4 border-pistachio bg-pistachio-wash/60 p-2.5 text-sm leading-relaxed text-forest-deep">
                            <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-pistachio-ink">
                              <Quote className="h-3 w-3" aria-hidden="true" />
                              Handover note for {teamShort(ref.toTeam)}, so {first} did not retell it
                            </span>
                            {ref.handoverNote}
                          </blockquote>
                        )}
                        {ref && !canReadHandoverNote(c, ref, staff, simulatedNow) && (
                          <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-dashed border-cream-border bg-cream-linen p-2 text-sm text-forest-deep">
                            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {ref.status === 'withdrawn'
                              ? `${first} withdrew sharing; the note is no longer available.`
                              : 'The handover note is private to the teams involved.'}
                          </p>
                        )}
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-forest-muted">
                          {e.team === 'student' || e.team === 'system' ? null : <TeamChip team={e.team} short />}
                          <span>{actorLabel(e, first, possessive(c))}</span>
                        </p>
                      </article>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}

      {view.hiddenTimelineCount > 0 && (
        <p className="mt-4 flex items-center gap-1.5 border-t border-cream-border pt-3 text-sm text-forest-muted">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          {view.hiddenTimelineCount} {view.hiddenTimelineCount === 1 ? 'entry is' : 'entries are'} private to other teams.
        </p>
      )}
    </section>
  );
};
