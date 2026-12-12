import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarX2,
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
    resetDemo,
    backfillHighlight,
    backfillOffers,
    acceptBackfillOffer,
  } = useWaypointStore();

  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const pendingOffer = backfillOffers.find((o) => o.status === 'pending');

  const handleCancelHighlight = () => {
    const res = triggerDemoCancelSlot();
    setDemoNotice(res.message);
  };

  const handleWorsening = () => {
    triggerDemoWorseningCheckIn();
    setDemoNotice(
      'Simulated worsening bridge check-in ("Getting harder"): priority automatically raised, staff alert created, and earlier slot offered.'
    );
  };

  const handleTimeJump = (days: number) => {
    advanceSimulatedTime(days);
    setDemoNotice(
      `Simulated clock advanced +${days} day${days > 1 ? 's' : ''}. Bridge check-ins and reminders sent to Student Messages.`
    );
  };

  const handleReset = () => {
    resetDemo();
    setDemoNotice('Demo reset to clean initial state (Maya ready at the 24/7 front door).');
  };

  const personaSurface = (id: string) => {
    if (id === 'mild') return 'border-pistachio bg-pistachio-wash';
    if (id === 'moderate') return 'border-lavender-border bg-lavender-wash';
    if (id === 'severe') return 'border-terracotta-border bg-terracotta-wash';
    return 'border-rose-border bg-rose-wash';
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Intro & Reset */}
      <section className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
              Live Demo Controls
            </h1>
            <p className="mt-1 text-sm text-forest-muted">
              Load contrasting student personas, trigger Smart Slot Backfill, advance time, or run
              the Wait-Time Simulator.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-eucalyptus-input bg-cream-linen px-3 py-2 text-xs">
              <UserCheck className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <label htmlFor="active-student-select" className="text-forest-muted">
                Viewing student:
              </label>
              <select
                id="active-student-select"
                value={activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                className="bg-transparent font-semibold text-forest-deep focus:outline-none"
              >
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.urgency})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta-border bg-terracotta-wash px-3.5 py-2 text-xs font-semibold text-terracotta-ink hover:bg-rose-wash"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset demo
            </button>
          </div>
        </div>

        {demoNotice && (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-pistachio bg-pistachio-wash px-4 py-3 text-xs font-semibold text-pistachio-ink"
          >
            {demoNotice}
          </div>
        )}
      </section>

      {/* 1. Persona Scenarios — Distinct Botanical Colour Blocks */}
      <section className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card">
        <h2 className="font-serif text-xl font-semibold text-forest-deep">
          1. Load Student Scenarios (Mild, Moderate/Maya, Severe, Safety Flag)
        </h2>
        <p className="mt-1 text-xs text-forest-muted">
          Pre-fill the quiz to click through live, or jump directly to the triaged outcome screen.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_PERSONAS.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col justify-between rounded-2xl border p-4 shadow-card ${personaSurface(
                p.id
              )}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-forest-deep">{p.label}</span>
                  {p.id === 'moderate' && (
                    <span className="rounded-full bg-butter px-2.5 py-0.5 text-[10px] font-bold text-forest-deep">
                      Main User
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs font-semibold text-forest-deep">{p.tagline}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-forest-muted">{p.story}</p>
              </div>

              <div className="mt-4 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => loadDemoPersona(p.id, false)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-eucalyptus-input bg-white px-3 py-2 text-xs font-semibold text-forest-deep hover:bg-cream"
                >
                  Pre-fill quiz (answer live)
                </button>
                <button
                  type="button"
                  onClick={() => loadDemoPersona(p.id, true)}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-forest px-3 py-2 text-xs font-semibold text-cream hover:bg-forest-hover"
                >
                  Jump to outcome
                  <ArrowRight className="h-3 w-3 text-butter" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Highlight Moments: Cancel & Backfill / Time / Escalation */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Cancel a slot -> Backfill */}
        <section className="rounded-3xl border border-pistachio bg-pistachio-wash p-5 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
            <CalendarX2 className="h-4 w-4" aria-hidden="true" />
            Highlight Moment: Smart Backfill
          </div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-forest-deep">
            Cancel a slot & refill automatically
          </h3>
          <p className="mt-1 text-xs text-forest-muted">
            Cancels an upcoming session and instantly offers it to the highest-urgency student on
            the waitlist.
          </p>
          <button
            type="button"
            onClick={handleCancelHighlight}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-cream hover:bg-forest-hover"
          >
            <Sparkles className="h-4 w-4 text-butter" aria-hidden="true" />
            Cancel a slot now
          </button>

          {backfillHighlight && (
            <div className="mt-4 rounded-2xl border border-pistachio bg-white p-3.5 text-xs">
              <div className="font-semibold text-pistachio-ink">Before → After (Demo Presenter View)</div>
              <div className="mt-1.5 space-y-1 text-forest-muted">
                <div>
                  <strong className="text-forest-deep">Cancelled:</strong> {backfillHighlight.freedBy} (
                  {backfillHighlight.freedSlotLabel})
                </div>
                <div>
                  <strong className="text-forest-deep">Offered to:</strong> {backfillHighlight.offeredTo}
                </div>
                <div>
                  <strong className="text-forest-deep">Before:</strong> {backfillHighlight.beforeLabel} →{' '}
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
                    className="rounded-lg bg-forest px-2.5 py-1.5 text-[11px] font-semibold text-cream hover:bg-forest-hover"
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
                    className="rounded-lg border border-eucalyptus-input bg-cream-linen px-2.5 py-1.5 text-[11px] font-semibold text-forest-deep"
                  >
                    Open student offer
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Advance Time */}
        <section className="rounded-3xl border border-lavender-border bg-lavender-wash p-5 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-lavender-ink">
            <Clock className="h-4 w-4" aria-hidden="true" />
            Simulated Time Travel
          </div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-forest-deep">
            Advance simulated clock
          </h3>
          <p className="mt-1 text-xs text-forest-muted">
            Trigger scheduled reminders and automated "How are you today?" bridge check-ins in
            Messages.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleTimeJump(1)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-lavender-cta px-3 py-2.5 text-xs font-semibold text-white hover:bg-lavender-hover"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              +1 day
            </button>
            <button
              type="button"
              onClick={() => handleTimeJump(7)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-lavender-border bg-white px-3 py-2.5 text-xs font-semibold text-lavender-ink hover:bg-cream"
            >
              <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
              +1 week
            </button>
          </div>
        </section>

        {/* Worsening Check-In */}
        <section className="rounded-3xl border border-terracotta-border bg-terracotta-wash p-5 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-terracotta-ink">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            Bridge Escalation
          </div>
          <h3 className="mt-1.5 font-serif text-lg font-semibold text-forest-deep">
            Simulate worsening check-in
          </h3>
          <p className="mt-1 text-xs text-forest-muted">
            Simulates a waiting student reporting "Getting harder", automatically raising priority
            and alerting staff.
          </p>
          <button
            type="button"
            onClick={handleWorsening}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-terracotta-cta px-4 py-2.5 text-xs font-semibold text-white hover:bg-terracotta-hover"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            Trigger worsening check-in
          </button>
        </section>
      </div>

      {/* 3. Wait-Time Simulator */}
      <WaitTimeSimulator />
    </div>
  );
};
