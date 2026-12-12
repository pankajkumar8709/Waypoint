import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Compass,
  HeartPulse,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { StudentSubTab, useWaypointStore } from '../../store/useWaypointStore';
import { CheckInFeeling } from '../../types/waypoint';
import { BotanicalHeaderArt } from '../common/BotanicalIllustrations';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { SafetyPathCard } from './SafetyPathCard';
import { deptName, firstNameOf, fmtDayDateTime, fmtDateTime, getNextSteps, plural, teamCounts } from './studentFormat';

interface StudentHomeProps {
  onNavigate: (tab: StudentSubTab) => void;
}

const CHANNEL_NAMES: Record<string, string> = {
  self_guided_tips: 'Self-Guided Calming Tools',
  peer_mentor: 'Peer Mentor Chat (24h)',
  group_workshop: 'Wellbeing Group Workshop',
  drop_in_session: 'Same-Week Drop-In Session',
  academic_advisor: 'Academic Advisor',
  financial_advisor: 'Financial Aid & Bursaries',
  disability_advisor: 'Disability & Accessibility',
  counsellor: '1-to-1 Student Counsellor',
  immediate_care: 'Immediate Human Care',
};

export const StudentHome: React.FC<StudentHomeProps> = ({ onNavigate }) => {
  const {
    activeStudent,
    counsellors,
    confirmSuggestedSlot,
    cancelBooking,
    acknowledgeSafetySelfGuided,
    rescheduleBooking,
    submitBridgeCheckIn,
    scheduleMildReminder,
    backfillOffers,
    acceptBackfillOffer,
    declineBackfillOffer,
    setQuizDraft,
    simulatedNow,
  } = useWaypointStore();

  const [showReschedule, setShowReschedule] = useState(false);
  const [checkInNote, setCheckInNote] = useState('');
  const [checkInToast, setCheckInToast] = useState<string | null>(null);

  const pendingOffer = backfillOffers.find(
    (o) => o.offeredToStudentId === activeStudent.id && o.status === 'pending'
  );

  const matchedDept = DEPARTMENTS_META.find((d) => d.id === activeStudent.assignedTeam);

  const availableRescheduleSlots = counsellors.flatMap((c) =>
    c.slots
      .filter((s) => {
        if (s.status === 'booked') return false;
        if (s.reservedForEmergency && activeStudent.urgency !== 'severe') return false;
        return s.id !== activeStudent.booking?.slotId;
      })
      .map((s) => ({ slot: s, counsellor: c }))
  );

  const handleBridgeTap = (feeling: CheckInFeeling) => {
    submitBridgeCheckIn(activeStudent.id, feeling, checkInNote.trim() || undefined);
    setCheckInNote('');
    if (feeling === 'harder') {
      setCheckInToast(
        'Thank you for being honest. We raised your priority and checked for an earlier slot.'
      );
    } else if (feeling === 'urgent') {
      setCheckInToast(
        'Immediate care options opened and duty staff have been alerted right away.'
      );
    } else {
      setCheckInToast('Check-in saved. Thank you for letting us know.');
    }
    setTimeout(() => setCheckInToast(null), 5000);
  };

  const outcomeSurfaceClass =
    activeStudent.urgency === 'severe'
      ? 'border-terracotta-border bg-terracotta-wash'
      : activeStudent.urgency === 'mild'
      ? 'border-pistachio bg-pistachio-wash'
      : 'border-cream-border bg-white';

  const careCounts = teamCounts(activeStudent);
  const nextStep = getNextSteps(activeStudent, simulatedNow)[0];
  const leadInv = activeStudent.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');

  const careTeamCard =
    careCounts.involved > 0 ? (
      <section
        aria-labelledby="home-careteam-heading"
        className="rounded-3xl border border-forest bg-white p-5 shadow-editorial sm:p-7"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
              <Users className="h-4 w-4" aria-hidden="true" />
              Your care team
            </span>
            <h2 id="home-careteam-heading" className="font-serif text-2xl font-semibold text-forest-deep">
              {plural(careCounts.involved, 'team')} {careCounts.involved === 1 ? 'is' : 'are'} working from one plan
              {careCounts.waiting > 0 ? `, ${careCounts.waiting} waiting to hear back` : ''}
            </h2>
            <p className="text-sm text-forest-muted">
              You only need to tell your story once.
              {leadInv ? ` ${firstNameOf(leadInv.staffName)} from ${deptName(leadInv.team)} is your main contact.` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('careteam')}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream shadow-card hover:bg-forest-hover"
          >
            See your care team
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 rounded-2xl bg-pistachio-wash p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-pistachio-ink">What happens next</p>
          {nextStep ? (
            <p className="mt-1 text-base font-semibold text-forest-deep">
              {nextStep.what}
              <span className="font-normal">
                {' '}
                on <time dateTime={nextStep.whenIso}>{fmtDayDateTime(nextStep.whenIso)}</time>, with{' '}
                {firstNameOf(nextStep.staffName)} from {deptName(nextStep.team)}.
              </span>
            </p>
          ) : (
            <p className="mt-1 text-base text-forest-deep">
              {careCounts.waiting > 0
                ? 'We are waiting to hear back from a team. Nothing is needed from you.'
                : 'Nothing is needed from you right now.'}
            </p>
          )}
        </div>
      </section>
    ) : null;
  return (
    <div className="space-y-6">
      {/* Pending Backfill Offer Banner */}
      {pendingOffer && (
        <div
          role="region"
          aria-label="Earlier appointment slot available"
          className="rounded-3xl border border-pistachio bg-pistachio-wash p-5 shadow-editorial sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3 py-1 text-xs font-semibold text-butter">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                An earlier time has opened up
              </span>
              <h3 className="mt-2.5 font-serif text-xl font-semibold text-forest-deep sm:text-2xl">
                Move up to {pendingOffer.slotLabel} with {pendingOffer.counsellorName}?
              </h3>
              <p className="mt-1 text-xs text-forest-muted">
                Another time has opened up, and you were first in line. Previously:{' '}
                <strong className="text-forest-deep">{pendingOffer.previousStudentBookingLabel}</strong>.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => acceptBackfillOffer(pendingOffer.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 min-h-[44px] py-2.5 text-sm font-semibold text-cream shadow-card hover:bg-forest-hover"
              >
                <CheckCircle2 className="h-4 w-4 text-pistachio" aria-hidden="true" />
                Accept this time
              </button>
              <button
                type="button"
                onClick={() => declineBackfillOffer(pendingOffer.id)}
                className="rounded-xl border border-eucalyptus-input bg-white px-4 min-h-[44px] py-2.5 text-sm font-semibold text-forest-deep hover:bg-cream"
              >
                No thanks
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Safety Path Override Card */}
      {activeStudent.status === 'immediate_care' && (
        <SafetyPathCard
          studentName={activeStudent.name}
          onOpenSelfHelp={() => onNavigate('tips')}
          onConfirmSafeForNow={() => {
            acknowledgeSafetySelfGuided(activeStudent.id);
            onNavigate('tips');
          }}
        />
      )}

      {activeStudent.urgency === 'safety' && activeStudent.status !== 'immediate_care' && (
        <section className="rounded-3xl border border-pistachio bg-pistachio-wash p-6 shadow-card">
          <h2 className="font-serif text-2xl font-semibold text-forest-deep">
            Gentle self-care tools are open for you
          </h2>
          <p className="mt-1 text-sm text-forest-muted">
            Immediate talk-now support lines are always one tap away if things feel heavy again.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('tips')}
              className="rounded-xl bg-forest px-4 min-h-[44px] py-2.5 text-sm font-semibold text-cream hover:bg-forest-hover"
            >
              Open calming tools
            </button>
            <button
              type="button"
              onClick={() => submitBridgeCheckIn(activeStudent.id, 'urgent')}
              className="rounded-xl border border-rose-border bg-rose-wash px-4 min-h-[44px] py-2.5 text-sm font-semibold text-rose-ink hover:bg-rose/40"
            >
              Show talk-now helplines again
            </button>
          </div>
        </section>
      )}

      {activeStudent.quizCompleted && careTeamCard}

      {/* Pre-quiz Front Door Welcome Hero — Deep Forest Editorial Block */}
      {!activeStudent.quizCompleted && (
        <section className="relative overflow-hidden rounded-3xl bg-forest p-6 text-cream shadow-editorial sm:p-9">
          <BotanicalHeaderArt className="pointer-events-none absolute bottom-0 right-0 h-44 w-96 opacity-90" />
          <div className="relative z-10 max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-butter px-3 py-1 text-xs font-semibold text-forest-deep">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              One Front Door · Open 24/7
            </span>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-cream sm:text-4xl">
              Hi {activeStudent.name.split(' ')[0]}, you don’t have to figure out where to go alone.
            </h1>
            <p className="text-sm leading-relaxed text-cream/90 sm:text-base">
              Whether you’re sleeping badly, overwhelmed, falling behind, or unsure if you need
              counselling, academic, financial, or disability support—take one 2-minute check-in.
              We’ll give you calming tools right away and connect the right team around you.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setQuizDraft((p) => ({ ...p, step: 0 }));
                  onNavigate('quiz');
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-butter px-5 py-3 text-sm font-semibold text-forest-deep shadow-card transition hover:bg-butter-wash focus-visible:outline-white"
              >
                Start 2-minute check-in
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tips')}
                className="inline-flex items-center gap-2 rounded-xl border border-pistachio/60 bg-forest-hover px-4 py-3 text-sm font-semibold text-cream transition hover:bg-forest-deep focus-visible:outline-butter"
              >
                Try calming tools first
              </button>
            </div>
            <p className="text-xs text-pistachio">
              Not a clinical diagnosis · Explicit consent before anything is shared
            </p>
          </div>
        </section>
      )}

      {!activeStudent.quizCompleted && careTeamCard}

      {/* Post-Quiz Outcome & Care Plan */}
      {activeStudent.quizCompleted && activeStudent.triageResult && activeStudent.urgency !== 'safety' && (
        <section className={`rounded-3xl border p-6 shadow-editorial sm:p-8 ${outcomeSurfaceClass}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <UrgencyBadge urgency={activeStudent.urgency} context="student" />
              <h2 className="font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
                {activeStudent.urgency === 'severe'
                  ? 'Based on your answers, we think talking to someone soon would help, so we’ve held a time for you.'
                  : activeStudent.urgency === 'moderate'
                    ? 'Here is a calm plan for tonight and the next few days'
                    : 'Gentle support ready whenever you want it'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setQuizDraft((p) => ({ ...p, step: 0 }));
                onNavigate('quiz');
              }}
              className="rounded-xl border border-eucalyptus-input bg-white px-3.5 min-h-[44px] py-2 text-sm font-semibold text-forest-deep hover:bg-cream-linen"
            >
              Retake check-in
            </button>
          </div>

          {/* Stepped-Care Plain Language Explanation — Soft Lavender Accent Block */}
          <div className="mt-5 rounded-2xl border border-lavender-border bg-lavender-wash p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-lavender-ink">
                Why we suggested this
              </span>
              <span className="rounded-full border border-lavender-border bg-white px-3 py-0.5 text-xs font-semibold text-forest-deep">
                {CHANNEL_NAMES[activeStudent.triageResult.recommendedChannel] ??
                  matchedDept?.name}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-forest-deep">
              {activeStudent.triageResult.routingReasonPlain}
            </p>
          </div>

          {/* MILD Outcome Actions */}
          {activeStudent.urgency === 'mild' && !activeStudent.booking && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-pistachio bg-white p-5 shadow-card">
                <h3 className="text-sm font-semibold text-forest-deep">
                  Calming tools for right now
                </h3>
                <p className="mt-1 text-xs text-forest-muted">
                  Try 2-minute 4-6 breathing or 5-4-3-2-1 grounding whenever stress spikes.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('tips')}
                  className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 min-h-[44px] py-2 text-sm font-semibold text-cream hover:bg-forest-hover"
                >
                  Open calming studio
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="rounded-2xl border border-cream-border bg-cream-linen p-5">
                <h3 className="text-sm font-semibold text-forest-deep">
                  Optional check-in reminder
                </h3>
                <p className="mt-1 text-xs text-forest-muted">
                  {activeStudent.reminderScheduledFor
                    ? 'Reminder set. We will send a gentle check-in in a few days.'
                    : 'Want us to nudge you gently in 3 days to see how you are holding up?'}
                </p>
                {!activeStudent.reminderScheduledFor && (
                  <button
                    type="button"
                    onClick={() => scheduleMildReminder(activeStudent.id)}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-xl border border-eucalyptus-input bg-white px-4 min-h-[44px] py-2 text-sm font-semibold text-forest-deep hover:bg-cream"
                  >
                    <Clock className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                    Check in again in 3 days
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MODERATE Suggested Slot (1-tap confirm) */}
          {activeStudent.suggestedSlot && !activeStudent.booking && (
            <div className="mt-5 rounded-2xl border border-pistachio bg-pistachio-wash p-5 shadow-card">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
                    Suggested Time · Matched to your needs
                  </span>
                  <div className="flex items-center gap-2 font-serif text-xl font-semibold text-forest-deep">
                    <Calendar className="h-5 w-5 text-forest" aria-hidden="true" />
                    <span>{activeStudent.suggestedSlot.slotLabel}</span>
                  </div>
                  <p className="text-xs text-forest-muted">
                    With <strong className="text-forest-deep">{activeStudent.suggestedSlot.counsellorName}</strong> (
                    {matchedDept?.shortName ?? 'Wellbeing'})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => confirmSuggestedSlot(activeStudent.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-cream shadow-card hover:bg-forest-hover"
                  >
                    <CalendarCheck2 className="h-4 w-4 text-butter" aria-hidden="true" />
                    Confirm this time
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReschedule((s) => !s)}
                    className="rounded-xl border border-eucalyptus-input bg-white px-4 min-h-[44px] py-2.5 text-sm font-semibold text-forest-deep hover:bg-cream"
                  >
                    See other times
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Confirmed / Auto-held Booking */}
          {activeStudent.booking && (
            <div className="mt-5 rounded-2xl border border-cream-border bg-white p-5 shadow-card">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-pistachio-wash px-3 py-0.5 text-xs font-semibold text-pistachio-ink">
                      <CalendarCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {activeStudent.urgency === 'severe' ? 'Priority slot held' : 'Confirmed session'}
                    </span>
                    {activeStudent.booking.isEmergencySlot && (
                      <span className="rounded-full bg-lavender-wash px-3 py-0.5 text-xs font-semibold text-lavender-ink">
                        Reserved rapid slot
                      </span>
                    )}
                  </div>
                  <div className="font-serif text-xl font-semibold text-forest-deep">
                    {activeStudent.booking.slotLabel}
                  </div>
                  <div className="text-sm text-forest-muted">
                    With <strong className="text-forest-deep">{activeStudent.booking.counsellorName}</strong>
                  </div>

                  {activeStudent.urgency === 'severe' && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-butter-border bg-butter-wash px-3 py-1.5 text-xs font-medium text-butter-ink">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      {activeStudent.booking.humanConfirmedByStaff
                        ? `Human follow-up confirmed by ${activeStudent.booking.humanConfirmedByName}`
                        : 'A duty team member will confirm with you today so you aren’t navigating this alone.'}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReschedule((s) => !s)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-eucalyptus-input bg-cream-linen px-3.5 min-h-[44px] py-2 text-sm font-semibold text-forest-deep hover:bg-cream"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      cancelBooking(
                        activeStudent.id,
                        "Student tapped 'I'm fine / Cancel' (triggers Smart Backfill)"
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-terracotta-border bg-terracotta-wash px-3.5 min-h-[44px] py-2 text-sm font-semibold text-terracotta-ink hover:bg-rose-wash"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    I’m fine · Cancel slot
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Inline Reschedule Slot Picker */}
          {showReschedule && (
            <div className="mt-4 rounded-2xl border border-cream-border bg-cream-linen p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-forest-deep">
                  Choose another open time
                </h3>
                <button
                  type="button"
                  onClick={() => setShowReschedule(false)}
                  className="min-h-[44px] px-2 text-sm font-semibold text-forest-muted hover:text-forest-deep"
                >
                  Close
                </button>
              </div>
              {availableRescheduleSlots.length === 0 ? (
                <p className="mt-2 text-xs text-forest-muted">
                  No additional times open right now—staying on your current time is fine.
                </p>
              ) : (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {availableRescheduleSlots.map(({ slot, counsellor }) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        rescheduleBooking(activeStudent.id, slot.id);
                        setShowReschedule(false);
                      }}
                      className="flex items-center justify-between rounded-xl border border-cream-border bg-white min-h-[44px] px-3.5 py-2.5 text-left text-sm transition hover:border-forest hover:bg-pistachio-wash"
                    >
                      <div>
                        <div className="font-semibold text-forest-deep">
                          {slot.dayLabel} · {slot.timeLabel}
                        </div>
                        <div className="text-forest-muted">{counsellor.name}</div>
                      </div>
                      <span className="rounded-lg bg-pistachio-wash px-2.5 py-1 font-semibold text-pistachio-ink">
                        Select
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Bridge Support While Waiting — Warm Linen & Lavender Colour Block */}
      <section className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card sm:p-7">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-lavender-ink">
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
            While you wait
          </span>
          <h2 className="font-serif text-2xl font-semibold text-forest-deep">
            How are you today?
          </h2>
          <p className="text-xs text-forest-muted">
            One tap lets your care team know. If things get harder while you wait, we will raise your priority and look for an earlier time.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            {
              id: 'okay' as CheckInFeeling,
              label: 'Feeling okay',
              style: 'border-pistachio bg-pistachio-wash hover:bg-pistachio/50 text-pistachio-ink',
            },
            {
              id: 'struggling' as CheckInFeeling,
              label: 'Still struggling',
              style: 'border-lavender-border bg-lavender-wash hover:bg-lavender/50 text-lavender-ink',
            },
            {
              id: 'harder' as CheckInFeeling,
              label: 'Getting harder',
              style: 'border-terracotta-border bg-terracotta-wash hover:bg-terracotta/30 text-terracotta-ink',
            },
            {
              id: 'urgent' as CheckInFeeling,
              label: 'Need urgent help',
              style: 'border-rose-border bg-rose-wash hover:bg-rose/50 text-rose-ink font-semibold',
            },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => handleBridgeTap(btn.id)}
              className={`rounded-2xl border px-3.5 min-h-[44px] py-3.5 text-center text-sm font-semibold shadow-card transition ${btn.style}`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <input
            type="text"
            aria-label="Optional check-in note"
            value={checkInNote}
            onChange={(e) => setCheckInNote(e.target.value)}
            placeholder="Add a short note if you like, for example: slept 3 hours last night"
            className="w-full rounded-xl border border-eucalyptus-input bg-white px-3.5 py-2.5 text-xs text-forest-deep placeholder:text-forest-muted"
          />
        </div>

        {checkInToast && (
          <div
            role="status"
            className="mt-3 rounded-xl border border-pistachio bg-pistachio-wash px-3.5 min-h-[44px] py-2.5 text-sm font-semibold text-pistachio-ink"
          >
            {checkInToast}
          </div>
        )}

        {/* Check-in history */}
        <div className="mt-5 border-t border-cream-border pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-forest-muted">
            Your check-in history
          </h3>
          {activeStudent.checkIns.length === 0 ? (
            <p className="mt-2 text-xs text-forest-muted">
              You have not checked in here yet. Tap one of the options above whenever you like.
            </p>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {activeStudent.checkIns.map((chk) => (
                <li
                  key={chk.id}
                  className="flex flex-col justify-between gap-1 rounded-xl border border-cream-border bg-white px-3.5 py-2.5 text-xs sm:flex-row sm:items-center"
                >
                  <div>
                    <span className="font-semibold capitalize text-forest-deep">
                      {chk.feeling === 'okay'
                        ? 'Feeling okay'
                        : chk.feeling === 'struggling'
                          ? 'Still struggling'
                          : chk.feeling === 'harder'
                            ? 'Getting harder'
                            : 'Needed urgent help'}
                    </span>
                    {chk.note && <span className="ml-2 text-forest-muted">— "{chk.note}"</span>}
                    {chk.escalatedTo && (
                      <span className="ml-2 rounded-full bg-terracotta-wash px-2.5 py-0.5 text-xs font-semibold text-terracotta-ink">
                        We raised your priority
                      </span>
                    )}
                  </div>
                  <span className="text-forest-muted">
                    {fmtDateTime(chk.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
