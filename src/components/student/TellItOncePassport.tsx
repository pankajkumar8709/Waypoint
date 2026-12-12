import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, Lock, Minus, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { useWaypointStore } from '../../store/useWaypointStore';
import { DepartmentId } from '../../types/waypoint';
import { ConsentPreview } from './ConsentPreview';
import {
  FIELD_META,
  deptName,
  emergencyInfo,
  firstNameOf,
  fmtDateTime,
  joinList,
  relativeDay,
  stoppedFields,
} from './studentFormat';

interface SwitchProps {
  checked: boolean;
  onChange: () => void;
  /** Accessible name, e.g. "Share with Academic Advising". */
  label: string;
  onText?: string;
  offText?: string;
}

/** A real switch: role=switch, keyboard operable, state shown as text as well as position. */
const Switch: React.FC<SwitchProps> = ({ checked, onChange, label, onText = 'On', offText = 'Off' }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-1.5"
  >
    <span
      aria-hidden="true"
      className={`relative inline-flex h-7 w-12 items-center rounded-full border-2 transition-colors ${
        checked ? 'border-forest bg-forest' : 'border-eucalyptus-input bg-white'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full transition-transform ${
          checked ? 'translate-x-6 bg-white' : 'translate-x-0.5 bg-eucalyptus-input'
        }`}
      />
    </span>
    <span className="w-9 text-left text-sm font-semibold text-forest-deep">{checked ? onText : offText}</span>
  </button>
);

const seenStorageKey = (studentId: string) => `waypoint.seenAccess.${studentId}`;

function loadSeen(studentId: string): Set<string> | null {
  try {
    const raw = localStorage.getItem(seenStorageKey(studentId));
    return raw ? new Set<string>(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function saveSeen(studentId: string, ids: string[]) {
  try {
    localStorage.setItem(seenStorageKey(studentId), JSON.stringify(ids));
  } catch {
    // Storage is optional in the prototype.
  }
}

const LOG_PAGE = 6;

export const TellItOncePassport: React.FC = () => {
  const {
    activeStudent,
    simulatedNow,
    toggleDepartmentConsent,
    toggleDepartmentField,
    updatePassportSummary,
  } = useWaypointStore();

  const [draftSummary, setDraftSummary] = useState(activeStudent.passportSummary);
  const [statusMsg, setStatusMsg] = useState('');
  const [showAllLog, setShowAllLog] = useState(false);
  const statusTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setDraftSummary(activeStudent.passportSummary);
  }, [activeStudent.id, activeStudent.passportSummary]);

  useEffect(() => () => window.clearTimeout(statusTimer.current), []);

  const announce = (msg: string) => {
    setStatusMsg(msg);
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatusMsg(''), 4000);
  };

  /* ---------- "new" indicator for the access log ---------- */
  const studentId = activeStudent.id;
  const [seen, setSeen] = useState<{ id: string; ids: Set<string> | null }>(() => ({
    id: studentId,
    ids: loadSeen(studentId),
  }));
  useEffect(() => {
    setSeen({ id: studentId, ids: loadSeen(studentId) });
  }, [studentId]);

  const logIdsRef = useRef<string[]>([]);
  logIdsRef.current = activeStudent.departmentAccessLog.map((e) => e.id);
  useEffect(
    () => () => saveSeen(studentId, logIdsRef.current),
    [studentId]
  );

  const log = useMemo(
    () => [...activeStudent.departmentAccessLog].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)),
    [activeStudent.departmentAccessLog]
  );
  const isNew = (id: string, timestamp: string) => {
    if (seen.id !== studentId) return false;
    if (seen.ids) return !seen.ids.has(id);
    // First visit: only treat very recent views as new, so a long history does not all shout "new".
    return Date.parse(simulatedNow) - Date.parse(timestamp) < 86_400_000;
  };
  const newCount = log.filter((e) => isNew(e.id, e.timestamp)).length;
  const markAllSeen = () => {
    saveSeen(studentId, logIdsRef.current);
    setSeen({ id: studentId, ids: new Set(logIdsRef.current) });
  };

  /* ---------- groups ---------- */
  const relevantIds = new Set<DepartmentId>([
    activeStudent.assignedTeam,
    ...activeStudent.involvements.filter((i) => i.status !== 'declined').map((i) => i.team),
  ]);
  const relevant = DEPARTMENTS_META.filter((d) => relevantIds.has(d.id));
  const others = DEPARTMENTS_META.filter((d) => !relevantIds.has(d.id));
  const othersOn = others.filter((d) => activeStudent.consentByDepartment[d.id]?.enabled).length;

  const enabledCount = Object.values(activeStudent.consentByDepartment).filter((d) => d.enabled).length;

  const handleSaveSummary = () => {
    updatePassportSummary(activeStudent.id, draftSummary);
    announce('Your wording is saved.');
  };

  const renderTeam = (dept: (typeof DEPARTMENTS_META)[number]) => {
    const consent = activeStudent.consentByDepartment[dept.id];
    const isEnabled = consent?.enabled ?? false;
    const inv = activeStudent.involvements.find((i) => i.team === dept.id);
    const notInvolved = !inv || inv.status === 'declined';
    const headingId = `dept-${dept.id}`;
    const stopped = stoppedFields(activeStudent, dept.id);

    return (
      <li
        key={dept.id}
        className={`rounded-2xl border p-4 transition ${
          isEnabled ? 'border-pistachio bg-pistachio-wash' : 'border-cream-border bg-cream-linen'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 id={headingId} className="flex items-center gap-1.5 text-sm font-semibold text-forest-deep">
              {isEnabled ? (
                <Unlock className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4 shrink-0 text-forest-muted" aria-hidden="true" />
              )}
              {dept.name}
            </h4>
            <p className="mt-0.5 text-sm text-forest-muted">{dept.description}</p>
            {isEnabled && notInvolved && (
              <p className="mt-1 text-xs text-forest-muted">
                Switched on, but they can only see anything once they are part of your care team.
              </p>
            )}
          </div>
          <Switch
            checked={isEnabled}
            label={isEnabled ? `Sharing with ${dept.name}` : `Not sharing with ${dept.name}`}
            onText="Sharing"
            offText="Not sharing"
            onChange={() => {
              toggleDepartmentConsent(activeStudent.id, dept.id);
              announce(
                isEnabled
                  ? `You stopped sharing with ${dept.name}.`
                  : `You are now sharing with ${dept.name}. You can stop any time.`
              );
            }}
          />
        </div>

        {isEnabled && (
          <fieldset className="mt-3 border-t border-pistachio pt-3">
            <legend className="sr-only">What {dept.name} can see</legend>
            <p className="mb-1.5 text-xs font-semibold text-forest-deep" aria-hidden="true">
              What they can see
            </p>
            <div className="flex flex-wrap gap-2">
              {FIELD_META.map((f) => {
                const active = consent.sharedFields.includes(f.id);
                const wasStopped = !active && stopped.has(f.id);
                const statusText = active ? 'Shared' : wasStopped ? 'Stopped by you' : 'Not shared yet';
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="switch"
                    aria-checked={active}
                    aria-label={
                      active
                        ? `${f.label}: shared with ${dept.name}`
                        : wasStopped
                          ? `${f.label}: you stopped sharing this with ${dept.name}`
                          : `${f.label}: not shared yet with ${dept.name}`
                    }
                    onClick={() => {
                      toggleDepartmentField(activeStudent.id, dept.id, f.id);
                      announce(
                        active
                          ? `${dept.name} can no longer see ${f.noun}.`
                          : `${dept.name} can now see ${f.noun}.`
                      );
                    }}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition ${
                      active
                        ? 'border-forest bg-white text-forest-deep'
                        : 'border-eucalyptus-input bg-cream-linen text-forest-muted'
                    }`}
                  >
                    {active ? (
                      <Check className="h-4 w-4 text-forest" aria-hidden="true" />
                    ) : (
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{f.label}</span>
                    <span aria-hidden="true" className="text-forest-muted">
                      &middot;
                    </span>
                    <span className="text-xs font-medium">{statusText}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
      </li>
    );
  };

  const fieldsPhrase = (fields: string[]) =>
    joinList(fields.map((f) => FIELD_META.find((m) => m.id === f)?.noun ?? f));

  const shownLog = showAllLog ? log : log.slice(0, LOG_PAGE);

  // Announce only the newest entry, never the whole list.
  const [logNote, setLogNote] = useState('');
  const lastLogRef = useRef<{ student: string; id: string | undefined } | null>(null);
  const newest = log[0];
  useEffect(() => {
    const last = lastLogRef.current;
    lastLogRef.current = { student: studentId, id: newest?.id };
    if (!last || last.student !== studentId || !newest || last.id === newest.id) return;
    const what = newest.viewedFields.length ? fieldsPhrase(newest.viewedFields) : 'your information';
    setLogNote(`New: ${firstNameOf(newest.staffName)} from ${deptName(newest.departmentId)} viewed ${what}.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newest?.id, studentId]);

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="passport-heading"
        className="rounded-3xl border border-lavender-border bg-lavender-wash p-5 shadow-editorial sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-[22rem]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender-cta px-3 py-1 text-xs font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Tell-it-once passport
            </span>
            <h2 id="passport-heading" className="mt-2.5 font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
              Tell your story once, and choose who sees it
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-forest-deep">
              Nothing is shared with a team until you switch it on. Once you do, they can read your summary instead of asking you to repeat yourself.
            </p>
          </div>
          <div className="rounded-2xl border border-lavender-border bg-white px-4 py-2.5 shadow-card">
            <div className="text-xs font-medium text-forest-muted">Teams you are sharing with</div>
            <div className="font-serif text-2xl font-semibold tabular-nums text-lavender-ink">
              {enabledCount} of {DEPARTMENTS_META.length}
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-lavender-border bg-white p-4 sm:p-5">
          <label htmlFor="passport-summary-input" className="text-sm font-semibold text-forest-deep">
            Your summary, in your words
          </label>
          <p className="mt-0.5 text-xs text-forest-muted">
            Built from your check-in using plain templates, not AI. You can change anything.
          </p>
          <textarea
            id="passport-summary-input"
            rows={3}
            value={draftSummary}
            onChange={(e) => setDraftSummary(e.target.value)}
            placeholder="Complete a check-in to fill in a gentle summary, or write a few words of your own."
            className="mt-2 w-full rounded-xl border border-eucalyptus-input bg-cream/50 p-3 text-sm text-forest-deep placeholder:text-forest-muted focus:bg-white"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-forest-muted">
              {activeStudent.passportSummaryConfirmed
                ? 'Confirmed. Only the teams you switch on can read it.'
                : 'Not shared until you switch on a team below.'}
            </span>
            <button
              type="button"
              onClick={handleSaveSummary}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream hover:bg-forest-hover"
            >
              <Check className="h-4 w-4 text-butter" aria-hidden="true" />
              Save my wording
            </button>
          </div>
        </div>
      </section>

      <ConsentPreview />

      <section
        aria-labelledby="controls-heading"
        className="rounded-3xl border border-cream-border bg-white p-5 shadow-card sm:p-7"
      >
        <h3 id="controls-heading" className="font-serif text-xl font-semibold text-forest-deep">
          Choose who can see what
        </h3>
        <p className="mt-1 text-sm text-forest-muted">
          Every switch starts off for new check-ins. Turn on a team, then pick which parts of your information they can read.
        </p>
        <p role="status" aria-live="polite" className="mt-2 min-h-[1.5rem] text-sm font-medium text-pistachio-ink">
          {statusMsg}
        </p>

        <h4 className="mt-2 text-xs font-semibold uppercase tracking-wider text-forest-muted">Most relevant to you</h4>
        <ul className="mt-2 grid gap-3 sm:grid-cols-2">{relevant.map(renderTeam)}</ul>

        <details className="mt-5 group" open={othersOn > 0}>
          <summary className="flex min-h-[44px] cursor-pointer items-center rounded-xl text-sm font-semibold text-forest-deep">
            Other teams ({others.length}){othersOn > 0 ? `, ${othersOn} switched on` : ''}
          </summary>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">{others.map(renderTeam)}</ul>
        </details>
      </section>

      <section
        aria-labelledby="seen-heading"
        className="rounded-3xl border border-cream-border bg-cream-linen p-5 shadow-card sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="seen-heading" className="flex items-center gap-2 font-serif text-xl font-semibold text-forest-deep">
            <Eye className="h-5 w-5 text-forest" aria-hidden="true" />
            Who has seen what
            {newCount > 0 && (
              <span className="rounded-full bg-lavender-cta px-2.5 py-0.5 font-sans text-xs font-semibold text-white">
                {newCount} new
              </span>
            )}
          </h3>
          {newCount > 0 && (
            <button
              type="button"
              onClick={markAllSeen}
              className="min-h-[44px] rounded-xl px-3 text-sm font-semibold text-forest-deep underline underline-offset-2 hover:bg-cream"
            >
              Mark all as seen
            </button>
          )}
        </div>
        <p className="mt-1 text-sm text-forest-muted">
          Each time someone opens your information, it is listed here.
        </p>
        <p role="status" aria-live="polite" className="sr-only">
          {logNote}
        </p>

        {log.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-cream-border bg-white p-5 text-center text-sm text-forest-muted">
            Nobody has looked at your information yet. If they do, you will see it here.
          </p>
        ) : (
          <>
            <ul className="mt-4 space-y-2.5">
              {shownLog.map((ev) => {
                const fresh = isNew(ev.id, ev.timestamp);
                const what = ev.viewedFields.length ? fieldsPhrase(ev.viewedFields) : 'your information';
                const em = emergencyInfo(activeStudent, ev);
                return (
                  <li
                    key={ev.id}
                    className={`rounded-2xl border bg-white p-4 text-sm ${
                      em.emergency
                        ? 'border-terracotta-border border-l-4'
                        : fresh
                          ? 'border-lavender-border'
                          : 'border-cream-border'
                    }`}
                  >
                    {em.emergency && (
                      <p className="mb-1.5 flex flex-wrap items-center gap-1.5 text-sm font-semibold text-terracotta-ink">
                        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Emergency access
                        <span className="sr-only">.</span>
                        {em.reason ? <span className="font-normal text-forest-deep">Reason logged: {em.reason}</span> : null}
                      </p>
                    )}
                    <p className="text-forest-deep">
                      {fresh && (
                        <span className="mr-2 inline-block rounded-full bg-lavender-wash px-2 py-0.5 text-xs font-semibold text-lavender-ink">
                          New
                        </span>
                      )}
                      <span className="font-semibold">{firstNameOf(ev.staffName)}</span> from {deptName(ev.departmentId)} viewed {what},{' '}
                      {relativeDay(ev.timestamp, simulatedNow)}.
                    </p>
                    <p className="mt-0.5 text-xs text-forest-muted">
                      <time dateTime={ev.timestamp}>{fmtDateTime(ev.timestamp)}</time>
                    </p>
                  </li>
                );
              })}
            </ul>
            {log.length > LOG_PAGE && (
              <button
                type="button"
                onClick={() => setShowAllLog((s) => !s)}
                aria-expanded={showAllLog}
                className="mt-3 min-h-[44px] rounded-xl border border-eucalyptus-input bg-white px-4 text-sm font-semibold text-forest-deep hover:bg-cream"
              >
                {showAllLog ? 'Show fewer' : `Show earlier (${log.length - LOG_PAGE})`}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
};
