import React, { useEffect, useRef, useState } from 'react';
import { CalendarCheck, Eye, HeartPulse, ListChecks, Lock, MessageSquareText, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FieldAccessMap, PassportField, StaffCaseView, StaffUser, StudentCase, SupportTopic } from '../../types/waypoint';
import {
  ActionStatus,
  BTN_SECONDARY,
  CARD,
  H3,
  HATCH,
  NoticePanel,
  formatShortDate,
  formatTime,
  firstNameOf,
  teamName,
  useActionStatus,
} from './caseShared';

const TOPIC_LABEL: Record<SupportTopic, string> = {
  overwhelmed: 'Feeling overwhelmed',
  sleep: 'Sleep',
  falling_behind: 'Falling behind with work',
  money: 'Money worries',
  access_needs: 'Access needs',
  loneliness: 'Feeling lonely',
};

const FEELING_LABEL: Record<string, string> = {
  okay: 'Feeling okay',
  struggling: 'Finding it hard',
  harder: 'Getting harder',
  urgent: 'Needs help soon',
};

const FIELDS: { id: PassportField; label: string; Icon: typeof Eye }[] = [
  { id: 'summary', label: 'Summary', Icon: MessageSquareText },
  { id: 'topics', label: 'Topics', Icon: ListChecks },
  { id: 'bookings', label: 'Bookings', Icon: CalendarCheck },
  { id: 'checkins', label: 'Check-ins', Icon: HeartPulse },
];

interface Props {
  c: StudentCase;
  view: StaffCaseView;
  staff: StaffUser;
  simulatedNow: string;
  onRequestEmergency: () => void;
  onRecordView: () => void;
}

const FieldContent: React.FC<{ field: PassportField; c: StudentCase }> = ({ field, c }) => {
  const first = firstNameOf(c.name);
  switch (field) {
    case 'summary':
      return c.passportSummary.trim() ? (
        <p className="text-sm leading-relaxed text-forest-deep">{c.passportSummary}</p>
      ) : (
        <p className="text-sm text-forest-muted">{first} has not written a summary yet.</p>
      );
    case 'topics': {
      const topics = c.quizAnswers?.topics ?? [];
      return topics.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {topics.map((t) => (
            <li key={t} className="rounded-full border border-lavender-border bg-lavender-wash px-2.5 py-0.5 text-xs font-semibold text-lavender-ink">
              {TOPIC_LABEL[t]}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-forest-muted">No topics chosen yet.</p>
      );
    }
    case 'bookings': {
      const b = c.booking ?? c.suggestedSlot;
      return b ? (
        <p className="text-sm text-forest-deep">
          <span className="font-semibold">{b.slotLabel}</span> with {b.counsellorName}
          {!c.booking && <span className="text-forest-muted"> (suggested, not yet confirmed)</span>}
        </p>
      ) : (
        <p className="text-sm text-forest-muted">No appointment booked.</p>
      );
    }
    case 'checkins':
      return c.checkIns.length ? (
        <ul className="space-y-1.5">
          {c.checkIns.slice(0, 3).map((k) => (
            <li key={k.id} className="text-sm text-forest-deep">
              <span className="font-semibold">{FEELING_LABEL[k.feeling] ?? k.feeling}</span>
              <span className="text-forest-muted"> · {formatShortDate(k.timestamp)}</span>
              {k.note ? <span> · {k.note}</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-forest-muted">No check-ins yet.</p>
      );
  }
};

/** 'Dr. Priya Shah' -> 'Priya'. */
const staffFirstName = (name: string): string =>
  name.replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '').trim().split(/\s+/)[0] || 'This colleague';

/** Four segments, one per field: filled = shared, hatched = locked. Text labels carry the meaning too. */
const AccessDots: React.FC<{ access: FieldAccessMap }> = ({ access }) => (
  <ul className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label="Fields open to you">
    {FIELDS.map(({ id, label }) => {
      const open = access[id];
      return (
        <li key={id} className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-deep">
          <span
            aria-hidden="true"
            style={open ? undefined : HATCH}
            className={`h-3.5 w-3.5 rounded-full border-2 transition-colors motion-reduce:transition-none ${
              open ? 'border-forest bg-forest' : 'border-forest-muted bg-white'
            }`}
          />
          {label}
          <span className="sr-only">: {open ? 'shared' : 'locked'}</span>
        </li>
      );
    })}
  </ul>
);

export const ConsentLens: React.FC<Props> = ({ c, view, staff, simulatedNow, onRequestEmergency, onRecordView }) => {
  const first = firstNameOf(c.name);
  const staffFirst = staffFirstName(staff.name);
  const [status, report] = useActionStatus();
  const openCount = FIELDS.filter((f) => view.fieldAccess[f.id]).length;
  const noAccess = openCount === 0 && view.involvedAs === 'none';

  // Fields whose state just changed get a brief ring, and the change is announced once, politely.
  const prevAccess = useRef<FieldAccessMap>(view.fieldAccess);
  const [justChanged, setJustChanged] = useState<PassportField[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const accessKey = FIELDS.map((f) => (view.fieldAccess[f.id] ? '1' : '0')).join('');
  useEffect(() => {
    const prev = prevAccess.current;
    const diff = FIELDS.filter((f) => prev[f.id] !== view.fieldAccess[f.id]).map((f) => f.id);
    prevAccess.current = { ...view.fieldAccess };
    if (diff.length === 0) return;
    setJustChanged(diff);
    setAnnouncement(`${staffFirst} can now see ${openCount} of 4 fields`);
    const t = window.setTimeout(() => setJustChanged([]), 2400);
    return () => window.clearTimeout(t);
    // accessKey summarises view.fieldAccess; openCount and staffFirst derive from the same render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessKey]);

  // Viewing is logged automatically, once per case, staff member and simulated time. The ref also guards StrictMode's double effect.
  const loggedKey = useRef<string | null>(null);
  const recordRef = useRef(onRecordView);
  recordRef.current = onRecordView;
  useEffect(() => {
    if (openCount === 0) return;
    const key = `${c.id}|${staff.id}|${simulatedNow}`;
    if (loggedKey.current === key) return;
    loggedKey.current = key;
    recordRef.current();
  }, [openCount, c.id, staff.id, simulatedNow]);
  const grant = c.emergencyAccess.find(
    (g) => g.staffId === staff.id && new Date(g.expiresIso).getTime() > new Date(simulatedNow).getTime()
  );

  return (
    <section aria-labelledby={`lens-${c.id}`} className={`${CARD} border-lavender-border bg-lavender-wash/40`}>
      {/* Redaction state at a glance */}
      <div className="-mx-1 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-lavender-border bg-white px-3 py-2.5">
        <p className="flex items-center gap-2 text-sm font-semibold text-forest-deep">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lavender-cta text-white" aria-hidden="true">
            <Lock className="h-3.5 w-3.5" />
          </span>
          <span>
            {view.emergencyAccessActive ? 'Viewing under emergency access' : `Viewing through ${first}'s consent`}:{' '}
            <span className="tabular-nums">{openCount} of 4 fields</span>
          </span>
        </p>
        <AccessDots access={view.fieldAccess} />
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lavender-cta text-white" aria-hidden="true">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h3 id={`lens-${c.id}`} className={H3}>
            What {first} has shared with you
          </h3>
          <p className="mt-0.5 text-sm text-forest-deep">
            Viewing as <strong>{staff.name}</strong> ({teamName(staff.team)})
          </p>
        </div>
      </div>

      {view.emergencyAccessActive && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-terracotta-border bg-terracotta-wash p-3 text-sm text-terracotta-ink">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Emergency access active</strong>
            {grant ? ` until ${formatTime(grant.expiresIso)}` : ''}, visible to {first}. Every field is open while it lasts.
          </p>
        </div>
      )}

      {noAccess ? (
        <NoticePanel
          Icon={Lock}
          headingLevel="h4"
          title="Not part of this care team yet"
          className="mt-4 bg-white"
          action={
            <button type="button" onClick={onRequestEmergency} className={BTN_SECONDARY}>
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Request emergency access
            </button>
          }
        >
          A team can join when someone refers the student to it with the student&apos;s agreement.
        </NoticePanel>
      ) : (
        <>
          <ul className="mt-4 space-y-2.5">
            {FIELDS.map(({ id, label, Icon }) => {
              const open = view.fieldAccess[id];
              const flash = justChanged.includes(id);
              return (
                <li
                  key={id}
                  className={`rounded-xl border p-3 transition-shadow duration-700 motion-reduce:transition-none ${
                    open ? 'border-pistachio bg-white' : 'border-cream-border bg-cream-linen'
                  } ${flash ? 'ring-4 ring-lavender-cta/50' : 'ring-0 ring-transparent'}`}
                  style={open ? undefined : HATCH}
                >                  <div className="flex items-center justify-between gap-2">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-forest-deep">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </h4>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                        open ? 'bg-pistachio-wash text-pistachio-ink' : 'bg-white text-forest-deep ring-1 ring-forest-muted/40'
                      }`}
                    >
                      {open ? <Eye className="h-3 w-3" aria-hidden="true" /> : <Lock className="h-3 w-3" aria-hidden="true" />}
                      {open ? 'Shared' : 'Locked'}
                    </span>
                  </div>
                  <div className="mt-2">
                    {open ? (
                      <FieldContent field={id} c={c} />
                    ) : (
                      <p className="flex items-start gap-1.5 text-sm text-forest-deep">
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="sr-only">Content hidden. </span>
                          {view.lockedReasons[id] ?? `${first} has not shared this with ${teamName(staff.team)}.`}
                        </span>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {openCount > 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-sm text-forest-muted">
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Your view is logged automatically, so {first} can see who looked.
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {openCount > 0 && (
              <button
                type="button"
                className={BTN_SECONDARY}
                onClick={() => {
                  onRecordView();
                  report({ ok: true, message: `Logged again in ${first}'s "Who has seen what" list. Repeat views at the same time are merged.` });
                }}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Log this view again
              </button>
            )}
            {openCount < 4 && !view.emergencyAccessActive && view.involvedAs !== 'none' && (
              <button type="button" className={BTN_SECONDARY} onClick={onRequestEmergency}>
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Request emergency access
              </button>
            )}
          </div>
          <ActionStatus status={status} className="mt-2" />
        </>
      )}
      {noAccess && <ActionStatus status={status} className="mt-2" />}
    </section>
  );
};
