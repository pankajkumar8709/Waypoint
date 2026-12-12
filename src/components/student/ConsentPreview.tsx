import React, { useMemo } from 'react';
import { Check, Minus, ShieldAlert } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { ALL_PASSPORT_FIELDS } from '../../engine/careTeam';
import { useWaypointStore } from '../../store/useWaypointStore';
import { DepartmentId, PassportField } from '../../types/waypoint';
import { FIELD_META, fmtTime, getTeamAccess, joinList, stoppedFields } from './studentFormat';

interface TeamAccess {
  id: DepartmentId;
  name: string;
  access: Record<PassportField, boolean>;
  /** staff holding a live emergency grant right now */
  emergencyGrants: { staffName: string; expiresIso: string }[];
  emergency: boolean;
  /** involved in the care team (not declined) */
  involved: boolean;
  /** student switched this team on */
  switchedOn: boolean;
  /** fields the student has stopped sharing with this team (as opposed to never shared) */
  stopped: Set<PassportField>;
}

/**
 * "What each team can see right now": computed by asking the engine what a real staff member
 * of each team would see, so it always matches what staff actually get.
 */
export const ConsentPreview: React.FC = () => {
  const { activeStudent, staffUsers, simulatedNow } = useWaypointStore();

  const teams = useMemo<TeamAccess[]>(() => {
    return DEPARTMENTS_META.map((dept) => {
      // Any live emergency grant (some, not every, member) opens that member's fields, and the student must see it.
      const { access, emergencyGrants } = getTeamAccess(activeStudent, staffUsers, dept.id, simulatedNow);
      const emergency = emergencyGrants.length > 0;
      const inv = activeStudent.involvements.find((i) => i.team === dept.id);
      return {
        id: dept.id,
        name: dept.name,
        access,
        emergencyGrants,
        emergency,
        involved: !!inv && inv.status !== 'declined',
        switchedOn: !!activeStudent.consentByDepartment[dept.id]?.enabled,
        stopped: stoppedFields(activeStudent, dept.id),
      };
    });
  }, [activeStudent, staffUsers, simulatedNow]);

  const canSee = (t: TeamAccess) => ALL_PASSPORT_FIELDS.filter((f) => t.access[f]);
  const seeing = teams.filter((t) => canSee(t).length > 0);
  const seeingNothing = teams.length - seeing.length;
  const rows = teams.filter((t) => t.involved || t.switchedOn || canSee(t).length > 0);

  const emergencyText = (t: TeamAccess): string =>
    t.emergency
      ? `, because of emergency access given to ${joinList(t.emergencyGrants.map((g) => g.staffName))} until ${joinList(t.emergencyGrants.map((g) => fmtTime(g.expiresIso)))}`
      : '';

  const statusOf = (t: TeamAccess, f: PassportField): string =>
    t.access[f] ? 'Shared' : t.stopped.has(f) ? 'Stopped by you' : 'Not shared';

  const describe = (t: TeamAccess): string => {
    const fields = canSee(t);
    const what =
      fields.length === ALL_PASSPORT_FIELDS.length
        ? 'everything'
        : joinList(fields.map((f) => FIELD_META.find((m) => m.id === f)!.noun));
    return `${t.name} can see ${what}${emergencyText(t)}.`;
  };

  const summary =
    seeing.length === 0
      ? 'No team can see anything about you right now.'
      : [
          ...seeing.map(describe),
          seeingNothing > 0
            ? `${seeingNothing} ${seeingNothing === 1 ? 'team cannot' : 'teams cannot'} see anything.`
            : '',
        ]
          .filter(Boolean)
          .join(' ');

  return (
    <section
      aria-labelledby="consent-preview-heading"
      className="rounded-3xl border border-cream-border bg-white p-5 shadow-card sm:p-7"
    >
      <h3 id="consent-preview-heading" className="font-serif text-xl font-semibold text-forest-deep">
        What each team can see right now
      </h3>
      <p role="status" className="mt-2 text-sm leading-relaxed text-forest-deep">
        {summary}
      </p>

      {rows.length === 0 && (
        <p className="mt-4 rounded-2xl border border-cream-border px-3 py-4 text-sm text-forest-muted sm:hidden">
          No team is involved yet, so nobody can see anything.
        </p>
      )}
      <ul className="mt-4 space-y-3 sm:hidden" aria-label="What each team can see">
        {rows.map((t) => (
          <li key={t.id} className="rounded-2xl border border-cream-border p-3.5">
            <p className="text-sm font-semibold text-forest-deep">{t.name}</p>
            {!t.involved && (
              <p className="mt-0.5 text-xs text-forest-muted">Switched on, but not part of your care team yet</p>
            )}
            {t.emergency && (
              <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-terracotta-ink">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Emergency access: {joinList(t.emergencyGrants.map((g) => g.staffName))} until{' '}
                {joinList(t.emergencyGrants.map((g) => fmtTime(g.expiresIso)))}
              </p>
            )}
            <dl className="mt-2 divide-y divide-cream-border">
              {FIELD_META.map((f) => {
                const open = t.access[f.id];
                return (
                  <div key={f.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                    <dt className="text-forest-deep">{f.label}</dt>
                    <dd
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold ${
                        open ? 'bg-pistachio-wash text-pistachio-ink' : 'text-forest-muted'
                      }`}
                    >
                      {open ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Minus className="h-3.5 w-3.5" aria-hidden="true" />}
                      {statusOf(t, f.id)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </li>
        ))}
      </ul>

      <div
        role="region"
        aria-label="Table of what each team can see, scrolls sideways if needed"
        tabIndex={0}
        className="mt-4 hidden overflow-x-auto rounded-2xl border border-cream-border sm:block"
      >
        <table className="w-full min-w-[26rem] border-collapse text-left text-sm">
          <caption className="sr-only">
            For each team involved with you, which parts of your information they can see.
          </caption>
          <thead className="bg-cream-linen">
            <tr>
              <th scope="col" className="px-3 py-2.5 text-xs font-semibold text-forest-deep">
                Team
              </th>
              {FIELD_META.map((f) => (
                <th
                  key={f.id}
                  scope="col"
                  className="px-1.5 py-2.5 text-center text-xs font-semibold text-forest-deep"
                >
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-4 text-sm text-forest-muted">
                  No team is involved yet, so nobody can see anything.
                </td>
              </tr>
            )}
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-cream-border align-top">
                <th scope="row" className="px-3 py-2.5 text-left text-sm font-semibold text-forest-deep">
                  {t.name}
                  {!t.involved && (
                    <span className="mt-0.5 block text-xs font-normal text-forest-muted">
                      Switched on, but not part of your care team yet
                    </span>
                  )}
                  {t.emergency && (
                    <span className="mt-0.5 flex items-center gap-1 text-xs font-medium text-terracotta-ink">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Emergency access: {joinList(t.emergencyGrants.map((g) => g.staffName))} until{' '}
                      {joinList(t.emergencyGrants.map((g) => fmtTime(g.expiresIso)))}
                    </span>
                  )}
                </th>
                {FIELD_META.map((f) => {
                  const open = t.access[f.id];
                  return (
                    <td key={f.id} className="px-1.5 py-2.5 text-center">
                      <span
                        className={`inline-flex flex-col items-center gap-0.5 rounded-lg px-1.5 py-1 text-xs font-semibold ${
                          open ? 'bg-pistachio-wash text-pistachio-ink' : 'text-forest-muted'
                        }`}
                      >
                        {open ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        )}
                        {statusOf(t, f.id)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-forest-muted">
        Teams not listed ({teams.length - rows.length}) are not part of your care team and cannot see anything.
      </p>

      <div className="mt-5 rounded-2xl bg-lavender-wash p-4 text-sm text-forest-deep">
        <p className="font-semibold">Information is only ever shared in three ways</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-relaxed">
          <li>You agree. This is the usual way, and it is what the switches below control.</li>
          <li>
            It is needed to keep you safe. We will always explain this to you, and it is recorded in
            “Who has seen what”.
          </li>
          <li>There is an emergency. You will always be shown when this happens.</li>
        </ul>
        <p className="mt-2.5 font-medium">You can change your mind at any time.</p>
      </div>
    </section>
  );
};
