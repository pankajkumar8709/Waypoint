import React, { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Eye,
  FileText,
  Hourglass,
  HeartPulse,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { getStudentTimeline } from '../../engine/careTeam';
import { visualFor } from '../staff/caseShared';
import { useWaypointStore } from '../../store/useWaypointStore';
import { CaseInvolvement, DepartmentId, StudentCase, TimelineEvent, TimelineKind } from '../../types/waypoint';
import {
  FIELD_META,
  TEAM_HELPS_WITH,
  deptName,
  deptShort,
  firstNameOf,
  fmtDate,
  fmtDateTime,
  fmtDayDateTime,
  getNextSteps,
  getTeamAccess,
  joinList,
  referralReasonForStudent,
  toSecondPerson,
  involvementStatusDetail,
  involvementStatusLabel,
  plural,
  relativeDay,
  staffRole,
  teamCounts,
} from './studentFormat';

/** Rewrite staff-voiced timeline text ("Maya checked in") so it speaks to the student ("You checked in"). */
function speakToStudent(text: string, c: StudentCase): string {
  // Timeline text is short and mostly past tense. If a rewrite is unsafe, the plain staff wording is kept.
  return toSecondPerson(text, c.name, c.pronouns) ?? text;
}

const KIND_ICON: Record<TimelineKind, React.ReactNode> = {
  intake: <FileText className="h-4 w-4" aria-hidden="true" />,
  referral: <Send className="h-4 w-4" aria-hidden="true" />,
  referral_accepted: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
  referral_declined: <Hourglass className="h-4 w-4" aria-hidden="true" />,
  note: <FileText className="h-4 w-4" aria-hidden="true" />,
  outreach: <MessageCircle className="h-4 w-4" aria-hidden="true" />,
  appointment: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />,
  action: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
  consent: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
  check_in: <HeartPulse className="h-4 w-4" aria-hidden="true" />,
  access: <Eye className="h-4 w-4" aria-hidden="true" />,
  closure: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
};

function timelineWording(e: TimelineEvent, c: StudentCase): { title: string; detail?: string; who: string } {
  const who =
    e.team === 'student' ? 'You' : e.team === 'system' ? 'Waypoint' : deptName(e.team);
  if (e.kind === 'consent') {
    return {
      title: e.team === 'student' ? 'You changed who can see your information' : `${deptShort(e.team)} recorded a change to who can see your information`,
      detail: e.detail ? speakToStudent(e.detail, c) : undefined,
      who,
    };
  }
  if (e.kind === 'access' && /emergency/i.test(`${e.title} ${e.detail ?? ''}`)) {
    const from = e.team === 'student' || e.team === 'system' ? 'a team' : deptShort(e.team);
    return {
      title: `Emergency access: someone from ${from} opened your information`,
      detail: e.detail ? speakToStudent(e.detail, c) : undefined,
      who,
    };
  }
  if (e.kind === 'access') {
    const from = e.team === 'student' || e.team === 'system' ? 'a team' : deptShort(e.team);
    return {
      title: `Someone from ${from} looked at your information`,
      detail: e.detail ? speakToStudent(e.detail, c) : undefined,
      who,
    };
  }
  return {
    title: speakToStudent(e.title, c),
    detail: e.detail ? speakToStudent(e.detail, c) : undefined,
    who,
  };
}

const TIMELINE_PAGE = 6;

export const CareTeamView: React.FC = () => {
  const { activeStudent, staffUsers, simulatedNow, referrals, setStudentSubTab } = useWaypointStore();
  const [showAll, setShowAll] = useState(false);

  const counts = teamCounts(activeStudent);
  const nextSteps = getNextSteps(activeStudent, simulatedNow);
  const hero = nextSteps[0];

  const involvements = useMemo(() => {
    const order = (i: CaseInvolvement) =>
      i.status === 'declined' ? 4 : i.role === 'lead' && i.status === 'active' ? 0 : i.status === 'active' ? 1 : i.status === 'invited' ? 2 : 3;
    return [...activeStudent.involvements]
      .filter((i) => i.status !== 'declined')
      .sort((a, b) => order(a) - order(b));
  }, [activeStudent.involvements]);

  const lead = activeStudent.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
  const invited = involvements.filter((i) => i.status === 'invited');
  const timeline = useMemo(
    () => [...getStudentTimeline(activeStudent)].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)),
    [activeStudent]
  );
  const shownTimeline = showAll ? timeline : timeline.slice(0, TIMELINE_PAGE);

  const pendingReferralFor = (team: string) =>
    referrals.find((r) => r.caseId === activeStudent.id && r.toTeam === team && r.status === 'pending');

  /** What an invited team can see right now, asked of the engine so it matches the Passport. */
  const sharingLine = (team: DepartmentId): string => {
    const { access } = getTeamAccess(activeStudent, staffUsers, team, simulatedNow);
    const open = FIELD_META.filter((m) => access[m.id]);
    if (open.length === 0) return 'Nothing is shared with them until you say yes.';
    return `They can see ${joinList(open.map((m) => m.noun))} you chose to share while they decide.`;
  };

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial sm:p-7">
        <h2 className="font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">Your care team</h2>
        <p className="mt-2 text-base leading-relaxed text-forest-deep">
          You only need to tell your story once. Everyone below works from the same plan.
        </p>
        <p className="mt-1 text-sm text-forest-muted">
          {counts.involved === 0
            ? 'No team is involved yet.'
            : `${plural(counts.involved, 'team')} ${counts.involved === 1 ? 'is' : 'are'} involved${
                counts.waiting > 0 ? `, and ${counts.waiting} ${counts.waiting === 1 ? 'is' : 'are'} waiting to hear back` : ''
              }.`}
        </p>
      </header>

      {/* What happens next */}
      <section
        aria-labelledby="next-heading"
        className="rounded-3xl bg-forest p-6 text-cream shadow-editorial sm:p-7"
      >
        <h3 id="next-heading" className="text-xs font-semibold uppercase tracking-wider text-pistachio">
          What happens next
        </h3>
        {hero ? (
          <>
            <p className="mt-2 font-serif text-2xl font-semibold leading-snug text-cream sm:text-3xl">{hero.what}</p>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-cream">
              <CalendarCheck2 className="h-5 w-5 shrink-0 text-butter" aria-hidden="true" />
              <time dateTime={hero.whenIso}>{fmtDayDateTime(hero.whenIso)}</time>
              <span aria-hidden="true">·</span>
              <span>
                {firstNameOf(hero.staffName)}, {deptName(hero.team)}
              </span>
            </p>
            <p className="mt-3 text-sm text-cream/90">
              {nextSteps.length > 1
                ? `${nextSteps.length - 1} more ${nextSteps.length - 1 === 1 ? 'step is' : 'steps are'} planned. You can see them below.`
                : 'Nothing else is planned right now.'}
            </p>
          </>
        ) : counts.waiting > 0 ? (
          <p className="mt-2 font-serif text-2xl font-semibold leading-snug text-cream">
            We are waiting to hear back from {plural(counts.waiting, 'team')}.
          </p>
        ) : (
          <p className="mt-2 font-serif text-2xl font-semibold leading-snug text-cream">
            Nothing is needed from you right now.
          </p>
        )}
      </section>

      {/* Main contact */}
      {lead && (
        <section
          aria-labelledby="contact-heading"
          className="rounded-3xl border border-pistachio bg-pistachio-wash p-5 shadow-card sm:p-6"
        >
          <h3 id="contact-heading" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
            <Phone className="h-4 w-4" aria-hidden="true" />
            Your main contact
          </h3>
          <p className="mt-2 font-serif text-2xl font-semibold text-forest-deep">
            {firstNameOf(lead.staffName)}
          </p>
          <p className="text-sm text-forest-deep">
            {staffRole(lead.staffName, staffUsers, lead.team) ?? 'Your lead contact'}, {deptName(lead.team)}
          </p>
          <p className="mt-2 text-sm text-forest-muted">
            If you are not sure who to ask, start with {firstNameOf(lead.staffName)}. They can bring in the other teams, so you do not have to explain again.
          </p>
        </section>
      )}

      {/* Team cards */}
      <section aria-labelledby="teams-heading">
        <h3 id="teams-heading" className="font-serif text-xl font-semibold text-forest-deep">
          The people helping you
        </h3>
        {involvements.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-cream-border bg-cream-linen p-5 text-sm text-forest-muted">
            When you share a check-in, the right team will appear here, with one named person to contact.
          </p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {involvements.map((inv) => {
              const isLead = inv.role === 'lead' && inv.status === 'active';
              const waiting = inv.status === 'invited';
              const detail = involvementStatusDetail(inv);
              const role = staffRole(inv.staffName, staffUsers, inv.team);
              return (
                <li
                  key={inv.team}
                  className={`relative rounded-2xl border p-4 ${
                    isLead
                      ? 'border-2 border-forest bg-white pt-9 shadow-card'
                      : waiting
                        ? 'border-butter-border bg-butter-wash'
                        : 'border-cream-border bg-white'
                  }`}
                >
                  {isLead && (
                    <span className="absolute -top-px left-4 inline-flex items-center gap-1.5 rounded-b-xl bg-forest px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cream">
                      <Star className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
                      Lead team
                    </span>
                  )}
                  <h4 className="flex items-center gap-2 font-serif text-lg font-semibold text-forest-deep">
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${visualFor(inv.team).marker}`}
                    >
                      {React.createElement(visualFor(inv.team).Icon, { className: 'h-4 w-4' })}
                    </span>
                    {deptName(inv.team)}
                  </h4>
                  {!isLead && !waiting && (
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-forest-muted">Contributing team</p>
                  )}
                  <p
                    className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      isLead
                        ? 'bg-forest text-cream'
                        : waiting
                          ? 'bg-white text-butter-ink'
                          : 'bg-pistachio-wash text-pistachio-ink'
                    }`}
                  >
                    {isLead ? (
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : waiting ? (
                      <Hourglass className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : inv.status === 'completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {involvementStatusLabel(inv)}
                  </p>
                  <p className="mt-2 text-sm text-forest-deep">{TEAM_HELPS_WITH[inv.team]}</p>
                  <p className="mt-2 text-sm text-forest-muted">
                    <span className="font-semibold text-forest-deep">{firstNameOf(inv.staffName)}</span>
                    {role ? `, ${role}` : ''}
                  </p>
                  <div className="mt-3 border-t border-cream-border pt-2.5 text-sm">
                    <span className="text-xs font-semibold uppercase tracking-wider text-forest-muted">What happens next</span>
                    {waiting ? (
                      <p className="mt-0.5 text-forest-deep">
                        {detail} {sharingLine(inv.team)}
                      </p>
                    ) : inv.nextAction && inv.nextActionDueIso ? (
                      <p className="mt-0.5 text-forest-deep">
                        {inv.nextAction}, <time dateTime={inv.nextActionDueIso}>{fmtDayDateTime(inv.nextActionDueIso)}</time>
                      </p>
                    ) : (
                      <p className="mt-0.5 text-forest-muted">Nothing planned right now.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Who has asked to see my information */}
      <section aria-labelledby="asked-heading" className="rounded-3xl border border-lavender-border bg-lavender-wash p-5 shadow-card sm:p-6">
        <h3 id="asked-heading" className="font-serif text-xl font-semibold text-forest-deep">
          Who has asked to see my information
        </h3>
        {invited.length === 0 ? (
          <p className="mt-2 text-sm text-forest-deep">
            No team is waiting for your permission. If one asks, it will appear here and nothing is shared until you decide.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-forest-deep">
              {plural(invited.length, 'team')} {invited.length === 1 ? 'has' : 'have'} been asked to help. You choose what each one can see, and you can say no.
            </p>
            <ul className="mt-3 space-y-2.5">
              {invited.map((inv) => {
                const ref = pendingReferralFor(inv.team);
                return (
                  <li key={inv.team} className="rounded-2xl border border-lavender-border bg-white p-4">
                    <p className="text-sm font-semibold text-forest-deep">{deptName(inv.team)}</p>
                    <p className="mt-0.5 text-sm text-forest-deep">{sharingLine(inv.team)}</p>
                    <p className="mt-0.5 text-sm text-forest-muted">
                      {ref
                        ? `${deptShort(ref.fromTeam)} suggested this on ${fmtDate(ref.createdAt)}: ${referralReasonForStudent(ref.reason, activeStudent.name, activeStudent.pronouns)}`
                        : `Asked to help on ${fmtDate(inv.joinedAt)}.`}
                    </p>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => setStudentSubTab('passport')}
              className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-lavender-cta px-4 py-2.5 text-sm font-semibold text-white hover:bg-lavender-hover"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Choose what they can see
            </button>
          </>
        )}
      </section>

      {/* Timeline */}
      <section aria-labelledby="timeline-heading" className="rounded-3xl border border-cream-border bg-cream-linen p-5 shadow-card sm:p-7">
        <h3 id="timeline-heading" className="font-serif text-xl font-semibold text-forest-deep">
          What has happened so far
        </h3>
        <p className="mt-1 text-sm text-forest-muted">Newest first. Private professional notes are never shown to other teams.</p>
        {timeline.length === 0 ? (
          <p className="mt-3 text-sm text-forest-muted">Nothing yet. Updates will appear here as they happen.</p>
        ) : (
          <>
            <ol className="mt-4 space-y-3">
              {shownTimeline.map((e) => {
                const w = timelineWording(e, activeStudent);
                return (
                  <li key={e.id} className="flex gap-3 rounded-2xl border border-cream-border bg-white p-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pistachio-wash text-pistachio-ink">
                      {KIND_ICON[e.kind]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-forest-deep">{w.title}</p>
                      {w.detail && <p className="mt-0.5 text-sm text-forest-muted">{w.detail}</p>}
                      <p className="mt-1 text-xs text-forest-muted">
                        {w.who} · <time dateTime={e.timestamp}>{relativeDay(e.timestamp, simulatedNow) === fmtDate(e.timestamp) ? '' : `${relativeDay(e.timestamp, simulatedNow)}, `}{fmtDateTime(e.timestamp)}</time>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
            {timeline.length > TIMELINE_PAGE && (
              <button
                type="button"
                onClick={() => setShowAll((s) => !s)}
                aria-expanded={showAll}
                className="mt-3 min-h-[44px] rounded-xl border border-eucalyptus-input bg-white px-4 py-2.5 text-sm font-semibold text-forest-deep hover:bg-cream"
              >
                {showAll ? 'Show fewer' : `Show earlier updates (${timeline.length - TIMELINE_PAGE})`}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
};
