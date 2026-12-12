import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  Footprints,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Wind,
} from 'lucide-react';
import { useWaypointStore } from '../../store/useWaypointStore';
import { BotanicalCornerSprig } from '../common/BotanicalIllustrations';
import { BreathingFigure } from './BreathingFigure';

// The 3D figure pulls in three.js, so load it on demand; the 2D figure is shown while it loads.
const BreathingFigure3D = lazy(() => import('./BreathingFigure3D'));

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Look gently around you and name 5 things you can see.' },
  { count: 4, sense: 'Touch', prompt: 'Notice 4 textures you can feel (your sleeves, chair, floor).' },
  { count: 3, sense: 'Hear', prompt: 'Listen for 3 quiet or distant sounds nearby.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 scents in the air, or recall 2 calming smells.' },
  { count: 1, sense: 'Taste', prompt: 'Notice 1 taste right now, or take a slow sip of water.' },
];

const PMR_GROUPS = [
  {
    name: 'Hands & forearms',
    instruction: 'Gently clench both fists for 5 seconds, notice the tension, then let them rest open.',
  },
  {
    name: 'Shoulders & neck',
    instruction: 'Lift your shoulders up toward your ears for 5 seconds, then drop them down heavy.',
  },
  {
    name: 'Jaw & forehead',
    instruction: 'Scrunch your forehead and unclench your jaw slowly, letting your tongue rest.',
  },
  {
    name: 'Legs & feet',
    instruction: 'Press your feet gently into the floor for 5 seconds, then release completely.',
  },
];

const SIMPLE_ACTIONS = [
  { id: 'water', label: 'Drink a glass of cool water', hint: 'Helps reset focus in 30 seconds' },
  { id: 'walk', label: 'Take a slow 5-minute walk', hint: 'Even just to the hallway or outside doorway' },
  { id: 'friend', label: 'Text one trusted friend or family member', hint: '"Hey, having a rough week — just wanted to say hi"' },
  { id: 'screens', label: 'Put your phone face-down for 10 minutes', hint: 'Give your eyes and mind a quiet pause' },
];

export const SelfHelpStudio: React.FC = () => {
  const { activeStudent, rulesConfig } = useWaypointStore();

  // Safety rule: NEVER show cold-water technique to anyone whose answers suggest self-harm
  const hideColdWater =
    activeStudent.urgency === 'safety' || Boolean(activeStudent.triageResult?.hideColdWaterTip);

  // Paced Breathing (4s inhale, 6s exhale, 120s total)
  const [breathingRunning, setBreathingRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);

  useEffect(() => {
    if (!breathingRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setBreathingRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [breathingRunning]);

  const elapsed = 120 - secondsLeft;
  const cyclePos = elapsed % 10; // 0..3 inhale (4s), 4..9 exhale (6s)
  const isInhale = cyclePos < 4;
  const phaseRemaining = isInhale ? 4 - cyclePos : 10 - cyclePos;

  // Grounding 5-4-3-2-1
  const [groundingIdx, setGroundingIdx] = useState(0);
  const [groundingNotes, setGroundingNotes] = useState<string[]>(['', '', '', '', '']);

  // Progressive Muscle Relaxation
  const [pmrDone, setPmrDone] = useState<number[]>([]);
  const [activePmr, setActivePmr] = useState<number>(0);

  // Simple actions
  const [actionsDone, setActionsDone] = useState<string[]>([]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card sm:p-7">
        <BotanicalCornerSprig className="pointer-events-none absolute right-2 top-2 h-20 w-28 opacity-80" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-butter">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Instant Calming Tools
          </span>
          <h2 className="mt-3 font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
            Support for right now, while you wait
          </h2>
          <p className="mt-1 text-sm text-forest-muted">
            Pick one gentle exercise below—no pressure to finish everything.
          </p>
        </div>
      </div>

      {/* 1. Paced Breathing (4s inhale / 6s exhale / 2 min) — Soft Pistachio Block */}
      <section
        aria-label="Paced breathing guide"
        className="rounded-3xl border border-pistachio bg-pistachio-wash p-6 shadow-card sm:p-7"
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-md space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
              <Wind className="h-4 w-4" aria-hidden="true" />
              Paced Breathing · 2 Minutes
            </div>
            <h3 className="font-serif text-2xl font-semibold text-forest-deep">
              Inhale for 4 seconds, exhale for 6
            </h3>
            <p className="text-sm text-forest-deep/85">
              Longer exhales signal your nervous system to slow down. Follow the circle at your own
              pace.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (secondsLeft === 0) setSecondsLeft(120);
                  setBreathingRunning((r) => !r);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream shadow-card transition hover:bg-forest-hover"
              >
                {breathingRunning ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />{' '}
                    {secondsLeft === 120 ? 'Start 2-min guide' : 'Resume'}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBreathingRunning(false);
                  setSecondsLeft(120);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-eucalyptus-input bg-white px-4 py-2.5 text-sm font-semibold text-forest-deep hover:bg-cream"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
              </button>
            </div>
          </div>

          {/* Animated figure: a person breathing with the guide */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-pistachio bg-white p-6 md:min-w-[280px]">
            <div className="relative flex h-52 w-52 items-center justify-center">
              <div
                aria-hidden="true"
                style={{
                  transitionDuration: breathingRunning ? (isInhale ? '4s' : '6s') : '0.6s',
                }}
                className={`absolute rounded-full transition-transform ease-in-out ${
                  breathingRunning
                    ? isInhale
                      ? 'h-48 w-48 scale-100 bg-pistachio'
                      : 'h-48 w-48 scale-75 bg-lavender/45'
                    : 'h-48 w-48 scale-90 bg-pistachio-wash'
                }`}
              />
              <Suspense
                fallback={
                  <BreathingFigure
                    phase={breathingRunning ? (isInhale ? 'inhale' : 'exhale') : 'idle'}
                    className="relative z-10 h-48 w-44"
                  />
                }
              >
                <BreathingFigure3D
                  phase={breathingRunning ? (isInhale ? 'inhale' : 'exhale') : 'idle'}
                  className="relative z-10 h-52 w-52"
                />
              </Suspense>
            </div>
            <div className="mt-1 text-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-forest-muted">
                {secondsLeft === 0
                  ? 'Complete'
                  : breathingRunning
                  ? isInhale
                    ? 'Breathe in'
                    : 'Breathe out'
                  : 'Ready'}
              </div>
              <div className="font-serif text-3xl font-semibold tabular-nums text-forest-deep">
                {breathingRunning ? `${phaseRemaining}s` : formatTimer(secondsLeft)}
              </div>
            </div>
            <p className="mt-2 text-center text-xs font-medium text-forest-muted" aria-live="polite">
              {secondsLeft === 0
                ? 'Well done. Take a moment before moving on.'
                : breathingRunning
                ? `${isInhale ? 'Breathe in slowly (4s)' : 'Breathe out gently (6s)'} · ${formatTimer(
                    secondsLeft
                  )} left`
                : '4s in · 6s out · 2:00 total'}
            </p>
          </div>
        </div>      </section>

      {/* 2. 5-4-3-2-1 Grounding (Lavender Block) + 3. PMR (Warm Linen Block) */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="5-4-3-2-1 grounding exercise"
          className="rounded-3xl border border-lavender-border bg-lavender-wash p-6 shadow-card"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-lavender-ink">
              5-4-3-2-1 Grounding
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-lavender-ink">
              Step {groundingIdx + 1} of 5
            </span>
          </div>

          <div className="mt-4 rounded-2xl border border-lavender-border bg-white p-5">
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-semibold text-lavender-cta">
                {GROUNDING_STEPS[groundingIdx].count}
              </span>
              <span className="text-base font-semibold text-forest-deep">
                things you {GROUNDING_STEPS[groundingIdx].sense.toLowerCase()}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-forest-muted">{GROUNDING_STEPS[groundingIdx].prompt}</p>
            <input
              type="text"
              aria-label={`Optional notes for ${GROUNDING_STEPS[groundingIdx].count} things you ${GROUNDING_STEPS[groundingIdx].sense}`}
              value={groundingNotes[groundingIdx]}
              onChange={(e) => {
                const copy = [...groundingNotes];
                copy[groundingIdx] = e.target.value;
                setGroundingNotes(copy);
              }}
              placeholder="Optional: jot a word or just notice quietly..."
              className="mt-3 w-full rounded-xl border border-eucalyptus-input bg-cream/50 px-3 py-2 text-sm text-forest-deep focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setGroundingIdx((i) => Math.max(0, i - 1))}
              disabled={groundingIdx === 0}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-forest-deep hover:bg-white/70 disabled:opacity-40"
            >
              Previous
            </button>
            <div className="flex gap-1.5">
              {GROUNDING_STEPS.map((s, idx) => (
                <button
                  key={s.count}
                  type="button"
                  aria-label={`Step ${idx + 1}: ${s.count} ${s.sense}`}
                  onClick={() => setGroundingIdx(idx)}
                  className={`h-2.5 w-2.5 rounded-full transition ${
                    idx === groundingIdx ? 'bg-lavender-cta' : 'bg-lavender'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setGroundingIdx((i) => Math.min(4, i + 1))}
              disabled={groundingIdx === 4}
              className="rounded-xl bg-lavender-cta px-4 py-2 text-xs font-semibold text-white hover:bg-lavender-hover disabled:opacity-40"
            >
              Next sense
            </button>
          </div>
        </section>

        {/* Progressive Muscle Relaxation */}
        <section
          aria-label="Progressive muscle relaxation"
          className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-forest">
              Progressive Muscle Relaxation
            </span>
            <span className="text-xs font-medium text-forest-muted tabular-nums">
              {pmrDone.length}/4 groups relaxed
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {PMR_GROUPS.map((g, idx) => {
              const done = pmrDone.includes(idx);
              const isCurrent = activePmr === idx;
              return (
                <div
                  key={g.name}
                  className={`rounded-2xl border p-3.5 transition ${
                    isCurrent
                      ? 'border-forest bg-white shadow-card'
                      : 'border-cream-border bg-cream/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActivePmr(idx)}
                      className="text-left text-sm font-semibold text-forest-deep"
                    >
                      {idx + 1}. {g.name}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPmrDone((prev) =>
                          prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                        )
                      }
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        done
                          ? 'bg-forest text-cream'
                          : 'bg-pistachio-wash text-pistachio-ink hover:bg-pistachio'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {done ? 'Released' : 'Mark done'}
                    </button>
                  </div>
                  {isCurrent && <p className="mt-1.5 text-xs text-forest-muted">{g.instruction}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 4. Simple Actions */}
      <section
        aria-label="Simple gentle actions"
        className="rounded-3xl border border-cream-border bg-white p-6 shadow-card"
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-forest">
          <Footprints className="h-4 w-4 text-eucalyptus" aria-hidden="true" />
          Small, Doable Next Steps
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SIMPLE_ACTIONS.map((act) => {
            const checked = actionsDone.includes(act.id);
            return (
              <button
                key={act.id}
                type="button"
                aria-pressed={checked}
                onClick={() =>
                  setActionsDone((prev) =>
                    prev.includes(act.id) ? prev.filter((x) => x !== act.id) : [...prev, act.id]
                  )
                }
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  checked
                    ? 'border-pistachio bg-pistachio-wash'
                    : 'border-cream-border bg-cream/50 hover:border-eucalyptus-input hover:bg-white'
                }`}
              >
                <CheckCircle2
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    checked ? 'text-forest' : 'text-eucalyptus'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <div className={`text-sm font-semibold ${checked ? 'line-through text-forest-muted' : 'text-forest-deep'}`}>
                    {act.label}
                  </div>
                  <div className="text-xs text-forest-muted">{act.hint}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Optional Cold-Water Tip — NEVER shown if safety flag / self-harm indicated */}
      {!hideColdWater && (
        <section className="rounded-2xl border border-butter-border bg-butter-wash p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-butter-ink" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-forest-deep">
                Optional: Cool water splash on face/wrists
              </h3>
            </div>
            <span className="rounded-full border border-butter-border bg-white px-2.5 py-0.5 text-xs font-semibold text-butter-ink">
              Pending clinician review
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-forest-deep/85">
            Splashing cool (not icy) water on your cheeks or holding a cool damp cloth for 20
            seconds can gently cue the body's dive reflex and slow a racing heart. Skip if cold
            temperatures feel uncomfortable.
          </p>
        </section>
      )}

      {/* Clinician Review Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-cream-border bg-cream-linen px-4 py-3 text-xs text-forest-muted">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
        <span>
          <strong className="text-forest-deep">Clinician review required before real-world use:</strong>{' '}
          {rulesConfig.notice}
        </span>
      </div>
    </div>
  );
};



