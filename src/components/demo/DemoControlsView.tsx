import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarX2,
  ChevronDown,
  Clock,
  FastForward,
  Flame,
  RotateCcw,
  Sparkles,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { DEMO_PERSONAS } from '../../data/seedData';
import { useWaypointStore } from '../../store/useWaypointStore';
import { WaitTimeSimulator } from './WaitTimeSimulator';

const MAYA_ID = 'stu-maya';

export const DemoControlsView: React.FC = () => {
  const {
    cases,
    activeStudentId,
    setActiveStudentId,
    setRoleView,
    setStudentSubTab,
    loadDemoPersona,
    triggerDemoCancelSlot,
    triggerDemoWorseningCheckIn,
    advanceSimulatedTime,
    simulatedNow,
    resetDemo,
    backfillHighlight,
    backfillOffers,
    acceptBackfillOffer,
  } = useWaypointStore();

  const [demoNotice, setDemoNotice] = useState<string | null>(null);
  const [resetMsg, setResetMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const resetBtnRef = useRef<HTMLButtonElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const askedRef = useRef(false);
  useEffect(() => {
    if (confirmReset) yesRef.current?.focus();
    else if (askedRef.current) resetBtnRef.current?.focus();
    askedRef.current = confirmReset;
  }, [confirmReset]);
  const [worseningNotice, setWorseningNotice] = useState<string | null>(null);

  const pendingOffer = backfillOffers.find((o) => o.status === 'pending');

  const simClock = new Date(simulatedNow).toLocaleString('en-GB', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const handleCancelHighlight = () => {
    const res = triggerDemoCancelSlot();
    setDemoNotice(res.message);
  };

  const handleWorsening = () => {
    // The store action returns nothing today; if it ever returns a result with a message, show that instead.
    const res = triggerDemoWorseningCheckIn() as unknown as { message?: string } | void;
    const msg =
      (res && typeof res === 'object' && res.message) ||
      'Worsening check-in sent for a waiting student ("Getting harder"). The priority is raised, a staff alert is created and an earlier slot is offered. Open the Staff view to see it.';
    setWorseningNotice(msg);
  };
  const handleTimeJump = (days: number) => {
    advanceSimulatedTime(days);
    setDemoNotice(
      `Simulated clock advanced +${days} day${days > 1 ? 's' : ''}. Bridge check-ins and reminders sent to Student Messages. Overdue tasks may now appear in the Impact panel.`
    );
  };

  const handleReset = () => {
    setConfirmReset(false);
    setResetMsg('Demo data is back to its starting state. This cannot be undone.');
    window.setTimeout(() => setResetMsg(''), 8000);
    const res = resetDemo() as unknown as { message?: string } | void;
    setWorseningNotice(null);
    setDemoNotice(
      (res && typeof res === 'object' && res.message) ||
        'Demo data reset to the seeded state. Check the student selector for who is active.'
    );
  };

  const PERSONA_LABEL: Record<string, string> = {
    mild: 'Demo student: mild',
    moderate: 'Demo student: moderate',
    severe: 'Demo student: severe',
    safety: 'Demo student: safety flag',
  };

  const personaSurface = (id: string) => {
    if (id === 'mild') return 'border-pistachio bg-pistachio-wash';
    if (id === 'moderate') return 'border-lavender-border bg-lavender-wash';
    if (id === 'severe') return 'border-terracotta-border bg-terracotta-wash';
    return 'border-rose-border bg-rose-wash';
  };

  const btnBase =
    'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold';

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Story controls */}
      <section
        aria-labelledby="story-controls"
        className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 id="story-controls" className="font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
              Story controls
            </h1>
            <p className="mt-1 max-w-xl text-sm text-forest-muted">
              Reset to the seeded state, move the simulated clock, or load a student persona. Front door and
              capacity demos are further down.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-h-[44px] items-center gap-2 rounded-xl border border-eucalyptus-input bg-cream-linen px-3 text-sm">
              <UserCheck className="h-4 w-4 text-forest" aria-hidden="true" />
              <label htmlFor="active-student-select" className="text-forest-muted">
                Viewing student:
              </label>
              <select
                id="active-student-select"
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                className="min-h-[40px] bg-transparent font-semibold text-forest-deep"
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.urgency})
                  </option>
                ))}
              </select>
            </div>

            {confirmReset ? (
              <div
                role="group"
                aria-label="Confirm reset"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setConfirmReset(false);
                }}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-terracotta-border bg-terracotta-wash px-3 py-1.5"
              >
                <span className="text-sm font-semibold text-terracotta-ink">Reset everything?</span>
                <button
                  ref={yesRef}
                  type="button"
                  onClick={handleReset}
                  className={`${btnBase} bg-terracotta-cta text-white hover:bg-terracotta-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest`}
                >
                  Yes, reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className={`${btnBase} border border-eucalyptus-input bg-white text-forest-deep hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest`}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                ref={resetBtnRef}
                type="button"
                onClick={() => setConfirmReset(true)}
                className={`${btnBase} border border-terracotta-border bg-terracotta-wash text-terracotta-ink hover:bg-rose-wash focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest`}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset demo data
              </button>
            )}
            <p role="status" aria-live="polite" className="basis-full text-sm font-semibold text-pistachio-ink">
              {resetMsg}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-lavender-border bg-lavender-wash p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-lavender-ink">
              <Clock className="h-4 w-4" aria-hidden="true" />
              Simulated clock
            </div>
            <p className="mt-1 font-serif text-lg font-semibold text-forest-deep" aria-live="polite">
              Now: {simClock}
            </p>
            <p className="mt-1 text-sm text-forest-muted">
              Moves the demo clock only, not real time. Triggers reminders, "How are you today?" check-ins and
              overdue task markers.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleTimeJump(1)}
                className={`${btnBase} bg-lavender-cta text-white hover:bg-lavender-hover`}
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                Advance 1 day
              </button>
              <button
                type="button"
                onClick={() => handleTimeJump(7)}
                className={`${btnBase} border border-lavender-border bg-white text-lavender-ink hover:bg-cream`}
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                Advance 1 week
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-pistachio bg-pistachio-wash p-5">
            <div className="text-sm font-semibold text-pistachio-ink">Jump to the hero story</div>
            <p className="mt-1 text-sm text-forest-muted">
              Maya Lin is bounced between teams. Open her as the active student in the view you need.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveStudentId(MAYA_ID);
                  setRoleView('split');
                }}
                className={`${btnBase} bg-forest text-cream hover:bg-forest-hover`}
              >
                Open Consent live
                <ArrowRight className="h-4 w-4 text-butter" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveStudentId(MAYA_ID);
                  setStudentSubTab('home');
                  setRoleView('student');
                }}
                className={`${btnBase} border border-eucalyptus-input bg-white text-forest-deep hover:bg-cream`}
              >
                Open as Maya
              </button>
            </div>
          </div>
        </div>

        <div role="status" aria-live="polite" className={demoNotice ? 'mt-4' : undefined}>
          {demoNotice && (
            <p className="rounded-2xl border border-pistachio bg-pistachio-wash px-4 py-3 text-sm font-semibold text-pistachio-ink">
              {demoNotice}
            </p>
          )}
        </div>
      </section>

      {/* Personas */}
      <section aria-labelledby="personas" className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card">
        <h2 id="personas" className="font-serif text-xl font-semibold text-forest-deep">
          Load a demo student (mild, moderate, severe, safety flag)
        </h2>
        <p className="mt-1 text-sm text-forest-muted">
          Pre-fill the quiz to click through live, or jump directly to the triaged outcome screen. Personas load into a separate synthetic demo student, so Maya Lin's seeded case is not changed.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_PERSONAS.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 shadow-card ${personaSurface(p.id)}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-forest-deep">{PERSONA_LABEL[p.id] ?? p.label}</span>
                  {p.id === 'moderate' && (
                    <span className="rounded-full bg-butter px-2.5 py-0.5 text-xs font-bold text-forest-deep">
                      Same story as Maya
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-forest-deep">{p.tagline}</p>
                <p className="mt-1 text-sm leading-relaxed text-forest-muted">{p.story}</p>
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => loadDemoPersona(p.id, false)}
                  className={`${btnBase} border border-eucalyptus-input bg-white text-forest-deep hover:bg-cream`}
                >
                  Pre-fill quiz (answer live)
                </button>
                <button
                  type="button"
                  onClick={() => loadDemoPersona(p.id, true)}
                  className={`${btnBase} bg-forest text-cream hover:bg-forest-hover`}
                >
                  Jump to outcome
                  <ArrowRight className="h-4 w-4 text-butter" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Secondary: front door and capacity demos */}
      <details className="group rounded-3xl border border-cream-border bg-white shadow-card">
        <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-6 py-4 font-serif text-xl font-semibold text-forest-deep [&::-webkit-details-marker]:hidden">
          <span>Front door and capacity demos</span>
          <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-6 px-6 pb-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Cancel a slot -> Backfill */}
            <section className="rounded-3xl border border-pistachio bg-pistachio-wash p-5 shadow-card">
              <div className="flex items-center gap-2 text-sm font-semibold text-pistachio-ink">
                <CalendarX2 className="h-4 w-4" aria-hidden="true" />
                Smart backfill
              </div>
              <h3 className="mt-1.5 font-serif text-lg font-semibold text-forest-deep">
                Cancel a slot and refill automatically
              </h3>
              <p className="mt-1 text-sm text-forest-muted">
                Cancels an upcoming session and instantly offers it to the highest-urgency student on the
                waitlist.
              </p>
              <button
                type="button"
                onClick={handleCancelHighlight}
                className={`${btnBase} mt-4 w-full bg-forest text-cream hover:bg-forest-hover`}
              >
                <Sparkles className="h-4 w-4 text-butter" aria-hidden="true" />
                Cancel a slot now
              </button>

              {backfillHighlight && (
                <div className="mt-4 rounded-2xl border border-pistachio bg-white p-3.5 text-sm">
                  <div className="font-semibold text-pistachio-ink">Before and after (presenter view)</div>
                  <div className="mt-1.5 space-y-1 text-forest-muted">
                    <div>
                      <strong className="text-forest-deep">Cancelled:</strong> {backfillHighlight.freedBy} (
                      {backfillHighlight.freedSlotLabel})
                    </div>
                    <div>
                      <strong className="text-forest-deep">Offered to:</strong> {backfillHighlight.offeredTo}
                    </div>
                    <div>
                      <strong className="text-forest-deep">Before:</strong> {backfillHighlight.beforeLabel}{' '}
                      <strong className="text-pistachio-ink">After: {backfillHighlight.afterLabel}</strong>
                    </div>
                  </div>
                  {pendingOffer && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          acceptBackfillOffer(pendingOffer.id);
                          setActiveStudentId(pendingOffer.offeredToStudentId);
                          setRoleView('student');
                          setStudentSubTab('home');
                        }}
                        className={`${btnBase} bg-forest text-cream hover:bg-forest-hover`}
                      >
                        Accept as {pendingOffer.offeredToStudentName}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStudentId(pendingOffer.offeredToStudentId);
                          setRoleView('student');
                          setStudentSubTab('home');
                        }}
                        className={`${btnBase} border border-eucalyptus-input bg-cream-linen text-forest-deep`}
                      >
                        Open student offer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Worsening Check-In */}
            <section className="rounded-3xl border border-terracotta-border bg-terracotta-wash p-5 shadow-card">
              <div className="flex items-center gap-2 text-sm font-semibold text-terracotta-ink">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                Bridge escalation
              </div>
              <h3 className="mt-1.5 font-serif text-lg font-semibold text-forest-deep">
                Simulate worsening check-in
              </h3>
              <p className="mt-1 text-sm text-forest-muted">
                Simulates a waiting student reporting "Getting harder", automatically raising priority and
                alerting staff.
              </p>
              <button
                type="button"
                onClick={handleWorsening}
                className={`${btnBase} mt-4 w-full bg-terracotta-cta text-white hover:bg-terracotta-hover`}
              >
                <Flame className="h-4 w-4" aria-hidden="true" />
                Trigger worsening check-in
              </button>
              <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold text-terracotta-ink">
                {worseningNotice}
              </p>
            </section>
          </div>

          <details className="group/sim rounded-2xl border border-cream-border bg-cream/40">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-5 py-3 font-semibold text-forest-deep [&::-webkit-details-marker]:hidden">
              <span>What-if wait-time model, illustrative assumptions</span>
              <ChevronDown className="h-4 w-4 transition-transform group-open/sim:rotate-180" aria-hidden="true" />
            </summary>
            <div className="p-3 sm:p-5">
              <WaitTimeSimulator />
            </div>
          </details>
        </div>
      </details>
    </div>
  );
};
