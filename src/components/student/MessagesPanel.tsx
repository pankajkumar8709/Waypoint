import React from 'react';
import { Bell, CalendarCheck2, Check, HeartPulse, Mail, MessageSquare, Sparkles } from 'lucide-react';
import { StudentSubTab, useWaypointStore } from '../../store/useWaypointStore';

interface MessagesPanelProps {
  onNavigate: (tab: StudentSubTab) => void;
}

export const MessagesPanel: React.FC<MessagesPanelProps> = ({ onNavigate }) => {
  const {
    activeStudent,
    messages,
    backfillOffers,
    acceptBackfillOffer,
    declineBackfillOffer,
    confirmSuggestedSlot,
    markMessageRead,
  } = useWaypointStore();

  const studentMessages = messages.filter((m) => m.studentId === activeStudent.id);
  const studentPendingOffers = backfillOffers.filter(
    (o) => o.offeredToStudentId === activeStudent.id && o.status === 'pending'
  );

  const channelBadge = (ch: 'sms' | 'email' | 'app') => {
    if (ch === 'sms') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-pistachio-wash px-2.5 py-0.5 text-[11px] font-semibold text-pistachio-ink">
          <MessageSquare className="h-3 w-3" aria-hidden="true" /> SMS
        </span>
      );
    }
    if (ch === 'email') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-lavender-wash px-2.5 py-0.5 text-[11px] font-semibold text-lavender-ink">
          <Mail className="h-3 w-3" aria-hidden="true" /> Email
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-butter-wash px-2.5 py-0.5 text-[11px] font-semibold text-butter-ink">
        <Bell className="h-3 w-3" aria-hidden="true" /> Waypoint
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial sm:p-7">
        <h2 className="font-serif text-2xl font-semibold text-forest-deep">
          Messages & Reminders
        </h2>
        <p className="mt-1 text-sm text-forest-muted">
          Simulated SMS, email, and gentle bridge check-in messages sent to{' '}
          <strong className="font-semibold text-forest-deep">{activeStudent.name}</strong>.
        </p>

        {/* Active Backfill Offers */}
        {studentPendingOffers.length > 0 && (
          <div className="mt-5 space-y-3">
            {studentPendingOffers.map((offer) => (
              <div
                key={offer.id}
                className="rounded-2xl border border-pistachio bg-pistachio-wash p-4 shadow-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pistachio-ink">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Smart Backfill Offer · Earlier Slot Opened
                  </span>
                  <span className="text-xs text-forest-muted">
                    Was: {offer.previousStudentBookingLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-forest-deep">
                  <strong>{offer.slotLabel}</strong> with {offer.counsellorName} just opened up.
                  Tap once to move into this earlier time.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => acceptBackfillOffer(offer.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-xs font-semibold text-cream hover:bg-forest-hover"
                  >
                    <Check className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
                    Accept earlier slot
                  </button>
                  <button
                    type="button"
                    onClick={() => declineBackfillOffer(offer.id)}
                    className="rounded-xl border border-eucalyptus-input bg-white px-3.5 py-2 text-xs font-semibold text-forest-deep hover:bg-cream"
                  >
                    Keep my current plan
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Message feed */}
        <div className="mt-5 space-y-3">
          {studentMessages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-cream-border bg-cream-linen p-8 text-center text-sm text-forest-muted">
              No messages yet. Complete a check-in or advance simulated time to see SMS/email
              confirmations and bridge reminders.
            </div>
          ) : (
            studentMessages.map((msg) => (
              <article
                key={msg.id}
                className={`rounded-2xl border p-4 transition ${
                  msg.read
                    ? 'border-cream-border bg-cream/50'
                    : 'border-lavender-border bg-lavender-wash/70 shadow-card'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {channelBadge(msg.channel)}
                    <h3 className="text-sm font-semibold text-forest-deep">{msg.title}</h3>
                  </div>
                  <span className="text-xs text-forest-subtle">
                    {new Date(msg.sentAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="mt-2 text-sm text-forest-muted">{msg.body}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {msg.actionType === 'confirm_slot' && activeStudent.suggestedSlot && (
                    <button
                      type="button"
                      onClick={() => {
                        confirmSuggestedSlot(activeStudent.id);
                        markMessageRead(msg.id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-1.5 text-xs font-semibold text-cream hover:bg-forest-hover"
                    >
                      <CalendarCheck2 className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
                      Confirm suggested slot
                    </button>
                  )}

                  {msg.actionType === 'bridge_checkin' && (
                    <button
                      type="button"
                      onClick={() => {
                        markMessageRead(msg.id);
                        onNavigate('home');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-lavender-cta px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-lavender-hover"
                    >
                      <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
                      Answer "How are you today?"
                    </button>
                  )}

                  {!msg.read && (
                    <button
                      type="button"
                      onClick={() => markMessageRead(msg.id)}
                      className="rounded-xl px-2.5 py-1 text-xs font-semibold text-forest-muted hover:bg-cream-linen"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
