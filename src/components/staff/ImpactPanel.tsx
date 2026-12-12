import React, { useMemo } from 'react';
import { AlertTriangle, Layers } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { isTaskOverdue, STORY_METRIC_LABEL } from '../../engine/careTeam';
import { dottedInitials, hasOpenField } from './caseShared';
import { useWaypointStore } from '../../store/useWaypointStore';
import type { OverlapFlag } from '../../types/waypoint';

const teamName = (id: string) => DEPARTMENTS_META.find((d) => d.id === id)?.shortName ?? id;

interface KpiProps {
  label: string;
  value: string | null;
  caption: string;
  tone?: 'default' | 'warn';
  className?: string;
}

const Kpi: React.FC<KpiProps> = ({ label, value, caption, tone = 'default', className = '' }) => (
  <div
    className={`flex flex-col rounded-2xl border p-5 shadow-card ${
      tone === 'warn' ? 'border-terracotta-border bg-terracotta-wash' : 'border-cream-border bg-white'
    } ${className}`}
  >
    <dt className="text-sm font-semibold text-forest-muted">{label}</dt>
    <dd className="mt-1">
      {value === null ? (
        <span className="text-lg font-semibold text-forest-subtle">No data yet</span>
      ) : (
        <span className="font-serif text-4xl font-semibold tabular-nums text-forest-deep">{value}</span>
      )}
    </dd>
    <dd className="mt-2 text-sm leading-relaxed text-forest-muted">{caption}</dd>
  </div>
);

interface BarRowProps {
  label: string;
  value: number;
  max: number;
  barClass: string;
  valueLabel: string;
}

const BarRow: React.FC<BarRowProps> = ({ label, value, max, barClass, valueLabel }) => (
  <div className="flex items-center gap-3 text-sm">
    <span className="w-24 shrink-0 text-forest-muted">{label}</span>
    <div className="h-4 flex-1 overflow-hidden rounded-full bg-cream-linen" aria-hidden="true">
      <div
        className={`h-full rounded-full ${barClass}`}
        style={{ width: `${max > 0 ? Math.max(value > 0 ? 4 : 0, (value / max) * 100) : 0}%` }}
      />
    </div>
    <span className="w-24 shrink-0 text-right font-semibold tabular-nums text-forest-deep">{valueLabel}</span>
  </div>
);

/** Overlap wording without free text or names. The viewer's own team's step may still be spelled out. */
const genericFlag = (f: OverlapFlag, viewerTeam?: string): { message: string; suggestion: string | null } => {
  if (f.id.includes(':overdue:')) {
    const team = f.teams[0];
    if (team && team === viewerTeam) return { message: f.message, suggestion: null };
    return { message: `${teamName(team)} has an overdue next step.`, suggestion: null };
  }
  if (f.id.includes(':dup:')) {
    return { message: 'Two teams contacted the student within 72 hours.', suggestion: 'Agree who speaks to the student next.' };
  }
  if (f.id.endsWith(':nolead')) {
    return { message: 'No team is leading this case.', suggestion: 'Name one lead team.' };
  }
  return { message: 'This case has an open flag.', suggestion: null };
};

export const ImpactPanel: React.FC = () => {
  const { leaderMetrics: m, cases, referrals, tasks, overlapFlagsByCase, simulatedNow, activeStaff, getViewForActiveStaff } =
    useWaypointStore();

  const openCases = useMemo(() => cases.filter((c) => !c.closure), [cases]);

  const fragmenting = useMemo(
    () =>
      openCases
        .map((c) => ({
          c,
          // Stable reference number: position in the full case list, never the student's name.
          ref: cases.findIndex((x) => x.id === c.id) + 1,
          teams: c.involvements.filter((i) => i.status !== 'declined' && i.status !== 'completed'),
          flags: overlapFlagsByCase[c.id] ?? [],
          // Identity and team detail only for cases the viewer's own team sits on.
          mine: !!activeStaff && c.involvements.some((i) => i.team === activeStaff.team && i.status !== 'declined'),
          // Other teams' free text needs an open field or the lead seat; otherwise the wording stays generic.
          full: (() => {
            const v = getViewForActiveStaff(c.id);
            return !!v && (hasOpenField(v) || v.involvedAs === 'lead');
          })(),
        }))
        .filter((x) => x.teams.length >= 3 || x.flags.length > 0)
        .sort((a, b) => b.teams.length - a.teams.length),
    [openCases, cases, overlapFlagsByCase, activeStaff, getViewForActiveStaff]
  );

  const teamLoad = useMemo(() => {
    const rows = DEPARTMENTS_META.map((d) => {
      const open = openCases.filter((c) =>
        c.involvements.some((i) => i.team === d.id && i.status !== 'declined' && i.status !== 'completed')
      ).length;
      const overdue = tasks.filter(
        (t) => t.team === d.id && t.status === 'open' && isTaskOverdue(t, simulatedNow)
      ).length;
      return { id: d.id, name: d.shortName, open, overdue };
    });
    return rows.filter((r) => r.open > 0 || r.overdue > 0).sort((a, b) => b.open - a.open);
  }, [openCases, tasks, simulatedNow]);
  const maxOpen = Math.max(1, ...teamLoad.map((r) => r.open));
  const maxOverdue = Math.max(1, ...teamLoad.map((r) => r.overdue));

  const funnel = useMemo(() => {
    const count = (s: string) => referrals.filter((r) => r.status === s).length;
    return [
      { label: 'Sent', value: referrals.length, cls: 'bg-forest' },
      { label: 'Accepted', value: count('accepted'), cls: 'bg-eucalyptus-input' },
      { label: 'Declined', value: count('declined'), cls: 'bg-terracotta-cta' },
      { label: 'Pending', value: count('pending'), cls: 'bg-lavender-cta' },
      { label: 'Withdrawn', value: count('withdrawn'), cls: 'bg-forest-subtle' },
    ];
  }, [referrals]);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
          Impact: is the joined-up case working?
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-forest-muted">
          Leaders see where support is fragmenting and where teams are stretched. Every figure below is
          calculated from the cases, referrals and tasks currently in the demo.
        </p>
      </header>

      <section aria-labelledby="impact-kpis">
        <h3 id="impact-kpis" className="sr-only">
          Headline measures
        </h3>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
          <Kpi
            className="lg:col-span-4"
            label="Multi-team cases"
            value={String(m.multiTeamCases)}
            caption={`Of ${m.openCases} open cases, ${m.multiTeamCases} involve two or more teams${
              m.multiTeamCases > 0 ? ` (about ${m.avgTeamsPerMultiTeamCase.toFixed(1)} teams each)` : ''
            }.`}
          />
          <Kpi
            className="lg:col-span-4"
            label={STORY_METRIC_LABEL}
            value={String(m.storyRetellsAvoided)}
            caption="Counts accepted referrals that passed a handover note. It does not measure how the student felt."
          />
          <Kpi
            className="lg:col-span-4"
            label="Referral accept rate"
            value={m.referralAcceptRatePct === null ? null : `${Math.round(m.referralAcceptRatePct)}%`}
            caption="Share of answered referrals that the receiving team accepted. Pending referrals are not counted."
          />
          <Kpi
            className="lg:col-span-3"
            label="Average hours to first contact"
            value={m.avgHoursToFirstContact === null ? null : `${m.avgHoursToFirstContact.toFixed(1)} h`}
            caption="From the check-in opening the case to the first action logged by a team."
          />
          <Kpi
            className="lg:col-span-3"
            label="Overdue tasks"
            value={String(m.overdueTasks)}
            tone={m.overdueTasks > 0 ? 'warn' : 'default'}
            caption={`${m.overdueTasks} of ${m.openTasks} open tasks are past their due date.`}
          />
          <Kpi
            className="lg:col-span-3"
            label="Duplicate outreach flags"
            value={String(m.duplicateOutreachFlags)}
            tone={m.duplicateOutreachFlags > 0 ? 'warn' : 'default'}
            caption="Cases where two teams were about to contact the same student about the same thing."
          />
          <Kpi
            className="lg:col-span-3 sm:max-lg:col-span-2"
            label="Cases with a named lead"
            value={`${Math.round(m.casesWithNamedLeadPct)}%`}
            caption="Open cases with a named lead team, so the student knows who to ask."
          />
        </dl>
      </section>

      <section
        aria-labelledby="impact-frag"
        className="rounded-3xl border border-cream-border bg-white p-6 shadow-card"
      >
        <h3 id="impact-frag" className="flex items-center gap-2 font-serif text-xl font-semibold text-forest-deep">
          <Layers className="h-5 w-5 text-terracotta-ink" aria-hidden="true" />
          Where support is fragmenting
        </h3>
        <p className="mt-1 text-sm text-forest-muted">
          Open cases with three or more teams, or with an overlap flag.
        </p>
        {fragmenting.length === 0 ? (
          <p className="mt-4 rounded-xl bg-pistachio-wash px-4 py-3 text-sm text-pistachio-ink">
            No fragmented cases right now.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {fragmenting.map(({ c, ref, teams, flags, mine, full }) => (
              <li key={c.id} className="rounded-2xl border border-cream-border bg-cream/50 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-forest-deep">
                    {mine ? `${dottedInitials(c.name)} · ${teams.length} teams` : `Case ${ref}`}
                  </span>
                  <span className="text-sm text-forest-muted">
                    {mine ? teams.map((t) => teamName(t.team)).join(', ') : 'Details are visible to teams on the case'}
                  </span>
                </div>
                {!mine && flags.length > 0 && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-butter-ink">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {flags.length} overlap {flags.length === 1 ? 'flag' : 'flags'} raised
                  </p>
                )}
                {mine && flags.map((f) => {
                  const text = full ? f : genericFlag(f, activeStaff?.team);
                  return (
                    <div key={f.id} className="mt-2 flex gap-2 rounded-xl border border-butter-border bg-butter-wash p-3 text-sm text-butter-ink">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">{text.message}</p>
                        {text.suggestion && <p className="mt-0.5">Suggestion: {text.suggestion}</p>}
                      </div>
                    </div>
                  );
                })}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="impact-load"
          className="rounded-3xl border border-cream-border bg-white p-6 shadow-card"
        >
          <h3 id="impact-load" className="font-serif text-xl font-semibold text-forest-deep">
            Load by team
          </h3>
          <p className="mt-1 text-sm text-forest-muted">Open cases involving each team, and its overdue tasks.</p>
          {teamLoad.length === 0 ? (
            <p className="mt-4 text-sm text-forest-muted">No open work.</p>
          ) : (
            <div className="mt-4 space-y-5">
              <div role="group" aria-label="Open cases per team" className="space-y-2">
                <p className="text-sm font-semibold text-forest-deep">Open cases</p>
                {teamLoad.map((r) => (
                  <BarRow
                    key={r.id}
                    label={r.name}
                    value={r.open}
                    max={maxOpen}
                    barClass="bg-forest"
                    valueLabel={`${r.open} ${r.open === 1 ? 'case' : 'cases'}`}
                  />
                ))}
              </div>
              <div role="group" aria-label="Overdue tasks per team" className="space-y-2">
                <p className="text-sm font-semibold text-forest-deep">Overdue tasks</p>
                {teamLoad.map((r) => (
                  <BarRow
                    key={r.id}
                    label={r.name}
                    value={r.overdue}
                    max={maxOverdue}
                    barClass="bg-terracotta-cta"
                    valueLabel={`${r.overdue} overdue`}
                  />
                ))}
              </div>
            </div>
          )}
        </section>

        <section
          aria-labelledby="impact-funnel"
          className="rounded-3xl border border-cream-border bg-white p-6 shadow-card"
        >
          <h3 id="impact-funnel" className="font-serif text-xl font-semibold text-forest-deep">
            Referral funnel
          </h3>
          <p className="mt-1 text-sm text-forest-muted">What happens to referrals between teams.</p>
          <div className="mt-4 space-y-2">
            {funnel.map((f) => (
              <BarRow
                key={f.label}
                label={f.label}
                value={f.value}
                max={Math.max(1, referrals.length)}
                barClass={f.cls}
                valueLabel={String(f.value)}
              />
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-cream-linen px-4 py-3 text-sm text-forest-deep">
            {referrals.length === 0
              ? 'No referrals have been sent yet.'
              : `${funnel[1].value} of ${referrals.length} referrals accepted, ${funnel[3].value} still waiting for a reply${
                  funnel[4].value > 0 ? `, ${funnel[4].value} withdrawn by the student` : ''
                }.`}
          </p>
        </section>
      </div>

      <p className="text-sm text-forest-muted">
        Figures come from synthetic demo data in this browser. They illustrate what a pilot would measure
        and are not results from a real service.
      </p>
    </div>
  );
};

export default ImpactPanel;
