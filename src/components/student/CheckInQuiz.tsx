import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarSearch,
  Check,
  Info,
  Lock,
  Sparkles,
} from 'lucide-react';
import { DEMO_PERSONAS } from '../../data/seedData';
import { QUIZ_QUESTIONS } from '../../config/triageRules';
import { useWaypointStore } from '../../store/useWaypointStore';
import {
  SafetyResponse,
  SupportPreference,
  SupportTopic,
} from '../../types/waypoint';

const TOPIC_OPTIONS: { id: SupportTopic; label: string; hint: string }[] = [
  { id: 'overwhelmed', label: 'Feeling overwhelmed or anxious', hint: 'Hard to switch off or catch a breath' },
  { id: 'sleep', label: 'Sleeping badly', hint: 'Trouble falling asleep, waking early, or exhausted' },
  { id: 'falling_behind', label: 'Falling behind on coursework', hint: 'Missed lectures, deadlines piling up' },
  { id: 'money', label: 'Money or housing worries', hint: 'Rent, shifts, bursary or unexpected bills' },
  { id: 'access_needs', label: 'Learning or accessibility support', hint: 'Focus, sensory needs, or exam adjustments' },
  { id: 'loneliness', label: 'Feeling isolated or disconnected', hint: 'Missing support or struggling to settle in' },
];

const SCALE_CHOICES = {
  mood: [
    { value: 0, label: 'Mostly steady', desc: 'A few normal ups and downs' },
    { value: 1, label: 'Up and down', desc: 'More flat or worried moments than usual' },
    { value: 2, label: 'Low or heavy most days', desc: 'Hard to feel hopeful or rested' },
    { value: 3, label: 'Very heavy or numb', desc: 'Carrying a lot right now' },
  ],
  sleep: [
    { value: 0, label: 'Sleeping fairly well', desc: 'Most nights feel restorative' },
    { value: 1, label: 'Restless or patchy', desc: 'Takes a while to drift off or stay asleep' },
    { value: 2, label: 'Barely sleeping or oversleeping', desc: 'Exhausted through classes' },
    { value: 3, label: 'Almost no restful sleep', desc: 'Running on empty for days' },
  ],
  coping: [
    { value: 0, label: 'Manageable', desc: 'Keeping up with basics okay' },
    { value: 1, label: 'Taking extra effort', desc: 'Getting through things, but drained' },
    { value: 2, label: 'Falling behind & stuck', desc: 'Starting tasks or replying feels hard' },
    { value: 3, label: 'Completely overwhelming', desc: 'Everyday basics feel too big right now' },
  ],
  duration: [
    { value: 0, label: 'Just a couple of days', desc: 'A recent rough patch' },
    { value: 1, label: 'About 1 to 2 weeks', desc: 'Starting to build up' },
    { value: 2, label: 'More than 2 weeks', desc: 'Has been lingering for a while' },
    { value: 3, label: 'For a long time', desc: 'Feeling worn down over months' },
  ],
};

const PREFERENCE_OPTIONS: { id: SupportPreference; label: string; desc: string }[] = [
  {
    id: 'self_guided',
    label: 'Quiet self-help tools right now',
    desc: 'Breathing, grounding, and a gentle check-in later',
  },
  {
    id: 'peer_or_group',
    label: 'A warm peer chat or small workshop',
    desc: 'Informal student mentor or practical sleep/calm session',
  },
  {
    id: 'practical_advisor',
    label: 'Practical advice (extensions, money, or adjustments)',
    desc: 'Get pointed straight to the right university team',
  },
  {
    id: 'one_to_one',
    label: 'Talking 1-to-1 with a counsellor',
    desc: 'A calm space with a trained person who listens',
  },
];

const SAFETY_OPTIONS: { id: SafetyResponse; label: string; desc: string }[] = [
  {
    id: 'none',
    label: 'No, I have not had those thoughts',
    desc: 'Just looking for support with stress, sleep, or life balance',
  },
  {
    id: 'fleeting',
    label: 'Sometimes, fleetingly when things feel heavy',
    desc: 'Opens immediate supportive options and a quick human check-in',
  },
  {
    id: 'active',
    label: 'Yes, and I could use someone to talk to right now',
    desc: 'Skips waiting lists and shows live support lines immediately',
  },
];

export const CheckInQuiz: React.FC = () => {
  const {
    quizDraft,
    setQuizDraft,
    submitQuiz,
    loadDemoPersona,
    calendarCheckInfo,
    activeStudent,
    setStudentSubTab,
  } = useWaypointStore();

  const totalSteps = 8;
  const step = quizDraft.step;
  const answers = quizDraft.answers;

  const [consentShare, setConsentShare] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const toggleTopic = (topic: SupportTopic) => {
    setValidationError(null);
    setQuizDraft((prev) => {
      const exists = prev.answers.topics.includes(topic);
      const nextTopics = exists
        ? prev.answers.topics.filter((t) => t !== topic)
        : [...prev.answers.topics, topic];
      return {
        ...prev,
        answers: { ...prev.answers, topics: nextTopics },
      };
    });
  };

  const goNext = () => {
    if (step === 0 && answers.topics.length === 0) {
      setValidationError('Please pick at least one thing on your mind so we can match support.');
      return;
    }
    setValidationError(null);
    setQuizDraft((prev) => ({ ...prev, step: Math.min(totalSteps - 1, prev.step + 1) }));
  };

  const goBack = () => {
    setValidationError(null);
    setQuizDraft((prev) => ({ ...prev, step: Math.max(0, prev.step - 1) }));
  };

  const handleFinish = () => {
    submitQuiz(answers, consentShare);
  };

  if (calendarCheckInfo?.active) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mx-auto max-w-2xl rounded-3xl border border-pistachio bg-pistachio-wash p-8 text-center shadow-editorial"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-forest text-butter animate-gentle-pulse">
          <CalendarSearch className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-serif text-2xl font-semibold text-forest-deep">
          Checking counsellor availability…
        </h2>
        <p className="mt-2 text-sm text-forest-muted">{calendarCheckInfo.summary}</p>
        <div className="mt-6 space-y-2 rounded-2xl border border-cream-border bg-white p-4 text-left text-xs text-forest-deep">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>Evaluating deterministic triage rules (no AI guesswork)</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>Matching counsellor specialisms & checking reserved emergency slots</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>Preparing instant calming tools for right now</span>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = step < 7 ? QUIZ_QUESTIONS[step] : null;
  const progressPct = Math.round(((step + 1) / totalSteps) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-butter-border bg-butter-wash px-4 py-3 text-xs text-butter-ink">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <strong className="font-semibold">Not a diagnosis:</strong> This 2-minute check-in simply
          helps us find the right support at the right speed—so you never have to guess which
          department to contact. Available 24/7.
        </div>
      </div>

      {step < 7 && (
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-cream-border bg-cream-linen px-4 py-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-muted">
          <Sparkles className="h-3.5 w-3.5 text-lavender-cta" aria-hidden="true" />
          Prefill demo answers:
        </span>
        {DEMO_PERSONAS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadDemoPersona(p.id, false)}
            className={`min-h-[44px] rounded-full border px-3.5 py-1 text-xs font-medium transition ${
              quizDraft.personaLabel === p.label
                ? 'border-lavender-cta bg-lavender-wash text-lavender-ink'
                : 'border-cream-border bg-white text-forest-deep hover:border-eucalyptus-input hover:bg-pistachio-wash'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      )}

      <div className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial sm:p-8">
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-medium text-forest-muted">
            <span>
              {step < 7 ? `Question ${step + 1} of 7` : 'Consent & privacy check'}
            </span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div
            role="progressbar"
            aria-label={step < 7 ? `Check-in progress, question ${step + 1} of 7` : 'Check-in progress, consent step'}
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-cream-linen"
          >
            <div
              className="h-full rounded-full bg-forest transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {step === 0 && currentQuestion && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest-deep">
              {currentQuestion.prompt}
            </h2>
            <p className="mt-1.5 text-sm text-forest-muted">{currentQuestion.helperText}</p>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {TOPIC_OPTIONS.map((opt) => {
                const selected = answers.topics.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTopic(opt.id)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-forest bg-pistachio-wash ring-1 ring-forest'
                        : 'border-cream-border bg-cream/60 hover:border-eucalyptus-input hover:bg-white'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-forest-deep">{opt.label}</span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                          selected
                            ? 'border-forest bg-forest text-cream'
                            : 'border-eucalyptus-input bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </div>
                    <span className="mt-1 text-xs text-forest-muted">{opt.hint}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step >= 1 && step <= 4 && currentQuestion && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest-deep">
              {currentQuestion.prompt}
            </h2>
            <p className="mt-1.5 text-sm text-forest-muted">{currentQuestion.helperText}</p>

            <div className="mt-5 space-y-2.5">
              {SCALE_CHOICES[currentQuestion.id as 'mood' | 'sleep' | 'coping' | 'duration'].map(
                (choice) => {
                  const key = currentQuestion.id as 'mood' | 'sleep' | 'coping' | 'duration';
                  const selected = answers[key] === choice.value;
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setQuizDraft((prev) => ({
                          ...prev,
                          answers: { ...prev.answers, [key]: choice.value },
                        }))
                      }
                      className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                        selected
                          ? 'border-lavender-cta bg-lavender-wash ring-1 ring-lavender-cta'
                          : 'border-cream-border bg-cream/60 hover:border-lavender-border hover:bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-forest-deep">{choice.label}</div>
                        <div className="text-xs text-forest-muted">{choice.desc}</div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-lavender-cta bg-lavender-cta text-white'
                            : 'border-eucalyptus-input bg-white'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

        {step === 5 && currentQuestion && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest-deep">
              {currentQuestion.prompt}
            </h2>
            <p className="mt-1.5 text-sm text-forest-muted">{currentQuestion.helperText}</p>

            <div className="mt-5 space-y-2.5">
              {PREFERENCE_OPTIONS.map((opt) => {
                const selected = answers.preference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setQuizDraft((prev) => ({
                        ...prev,
                        answers: { ...prev.answers, preference: opt.id },
                      }))
                    }
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-forest bg-pistachio-wash ring-1 ring-forest'
                        : 'border-cream-border bg-cream/60 hover:border-eucalyptus-input hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-forest-deep">{opt.label}</div>
                      <div className="text-xs text-forest-muted">{opt.desc}</div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-forest bg-forest text-cream'
                          : 'border-eucalyptus-input bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 6 && currentQuestion && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest-deep">
              {currentQuestion.prompt}
            </h2>
            <p className="mt-1.5 text-sm text-forest-muted">{currentQuestion.helperText}</p>

            <div className="mt-5 space-y-2.5">
              {SAFETY_OPTIONS.map((opt) => {
                const selected = answers.safety === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setQuizDraft((prev) => ({
                        ...prev,
                        answers: { ...prev.answers, safety: opt.id },
                      }))
                    }
                    className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                      selected
                        ? opt.id === 'none'
                          ? 'border-forest bg-pistachio-wash ring-1 ring-forest'
                          : 'border-rose-ink bg-rose-wash ring-1 ring-rose-ink'
                        : 'border-cream-border bg-cream/60 hover:border-eucalyptus-input hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-forest-deep">{opt.label}</div>
                      <div className="text-xs text-forest-muted">{opt.desc}</div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? opt.id === 'none'
                            ? 'border-forest bg-forest text-cream'
                            : 'border-terracotta-cta bg-terracotta-cta text-white'
                          : 'border-eucalyptus-input bg-white'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <label htmlFor="optional-note" className="block text-xs font-semibold text-forest-deep">
                Anything else in your own words? (Optional — only shared if you consent on the next
                screen)
              </label>
              <textarea
                id="optional-note"
                rows={2}
                value={answers.optionalNote ?? ''}
                onChange={(e) =>
                  setQuizDraft((prev) => ({
                    ...prev,
                    answers: { ...prev.answers, optionalNote: e.target.value },
                  }))
                }
                placeholder="e.g., Not sure if I need counselling, academic extensions, or disability support..."
                className="mt-1.5 w-full rounded-xl border border-eucalyptus-input bg-cream/50 px-3.5 py-2.5 text-sm text-forest-deep placeholder:text-forest-subtle focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4 rounded-2xl border border-lavender-border bg-lavender-wash p-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-lavender-ink">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Your privacy & consent
            </div>
            <h2 className="font-serif text-2xl font-semibold text-forest-deep">
              Before we match you, who may see your check-in?
            </h2>
            <p className="text-sm leading-relaxed text-forest-deep/90">
              We collect only what helps route you safely. Your answers are never shared across
              university departments without your say-so, and you can revoke access anytime inside
              your <strong>Tell-It-Once Passport</strong>.
            </p>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-lavender-border bg-white p-4 transition hover:border-lavender-cta">
              <input
                type="checkbox"
                checked={consentShare}
                onChange={(e) => setConsentShare(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-eucalyptus-input accent-forest"
              />
              <div>
                <div className="text-sm font-semibold text-forest-deep">
                  Yes, share a short summary with my matched support team ({activeStudent.name})
                </div>
                <p className="mt-0.5 text-xs text-forest-muted">
                  So you do not have to repeat your story when we connect you. Leave this unticked if you
                  only want private self-help guidance right now.
                </p>
              </div>
            </label>

            {consentShare && (
              <p role="status" className="flex items-center gap-2 rounded-xl border border-pistachio bg-pistachio-wash px-3.5 py-2.5 text-sm font-semibold text-pistachio-ink">
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                Okay: sharing is chosen per team in your Passport after you finish.
              </p>
            )}

            <p className="text-sm leading-relaxed text-forest-deep/90">
              Sharing is chosen team by team, in <strong>Choose who can see what</strong> on your Passport tab,
              after your check-in. Nothing is shared with any team until you switch it on there.{' '}
              <button
                type="button"
                onClick={() => setStudentSubTab('passport')}
                className="font-semibold text-lavender-ink underline underline-offset-2 hover:text-forest-deep"
              >
                Open my Passport
              </button>
            </p>

            {!consentShare && (
              <div className="rounded-xl border border-cream-border bg-cream-linen p-3.5 text-xs text-forest-deep">
                Private mode selected: Staff will not see your quiz answers or summary unless you
                turn sharing on later in your Passport.
              </div>
            )}
          </div>
        )}

        {validationError && (
          <p role="alert" className="mt-4 rounded-xl border border-terracotta-border bg-terracotta-wash px-3.5 py-2.5 text-xs font-semibold text-terracotta-ink">
            {validationError}
          </p>
        )}

        <div className="mt-7 flex items-center justify-between gap-3 border-t border-cream-border pt-5">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-forest transition hover:bg-cream-linen disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream shadow-card transition hover:bg-forest-hover"
            >
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 rounded-xl bg-lavender-cta px-5 py-2.5 text-sm font-semibold text-white shadow-card transition hover:bg-lavender-hover"
            >
              See my support plan
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
