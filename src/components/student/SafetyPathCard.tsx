import React, { useState } from 'react';
import { HeartHandshake, MessageCircle, PhoneCall, ShieldAlert, Sparkles } from 'lucide-react';
import { StudentSubTab } from '../../store/useWaypointStore';

interface SafetyPathCardProps {
  studentName: string;
  onOpenSelfHelp: (tab?: StudentSubTab) => void;
  onConfirmSafeForNow: () => void;
}

export const SafetyPathCard: React.FC<SafetyPathCardProps> = ({
  studentName,
  onOpenSelfHelp,
  onConfirmSafeForNow,
}) => {
  const [calledPlaceholder, setCalledPlaceholder] = useState<string | null>(null);

  const firstName = studentName.split(' ')[0];

  return (
    <section
      aria-label="Immediate care and support options"
      className="rounded-3xl border border-rose-border bg-rose-wash p-6 shadow-editorial sm:p-8"
    >
      <div className="space-y-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-border bg-white px-3 py-1 text-xs font-semibold text-rose-ink">
          <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
          Immediate Human Care
        </span>
        <h2 className="font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
          {firstName}, you do not have to carry this alone right now.
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-forest-deep/90">
          Thank you for telling us honestly how heavy things feel. Instead of putting you in a
          waiting queue days away, we have alerted our duty wellbeing team right now and opened
          immediate ways to talk to a real person.
        </p>
      </div>

      <div className="mt-5 rounded-2xl border border-butter-border bg-butter-wash p-4 text-xs text-butter-ink">
        <strong className="font-semibold">Placeholder notice:</strong> The numbers below are
        clearly marked placeholders for this prototype and{' '}
        <strong>must be replaced with verified local campus and national services</strong> before
        deployment.
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setCalledPlaceholder('Campus duty line: 0800 123 4XX')}
          className="flex flex-col items-start gap-2 rounded-2xl border border-terracotta-border bg-white p-4 text-left shadow-card transition hover:border-terracotta-cta hover:bg-terracotta-wash"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-forest-deep">
            <PhoneCall className="h-4 w-4 text-terracotta-ink" aria-hidden="true" />
            Talk to campus duty staff now
          </span>
          <span className="rounded-md border border-dashed border-butter-ink bg-butter-wash px-2 py-1 text-xs font-semibold text-butter-ink">
            Campus duty line: 0800 123 4XX
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCalledPlaceholder('National helpline 0800 765 4XX [placeholder: check locally]')}
          className="flex flex-col items-start gap-2 rounded-2xl border border-lavender-border bg-white p-4 text-left shadow-card transition hover:border-lavender-cta hover:bg-lavender-wash"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-forest-deep">
            <PhoneCall className="h-4 w-4 text-lavender-ink" aria-hidden="true" />
            24/7 free, confidential helpline
          </span>
          <span className="text-xs text-forest-muted">
            National helpline: 0800 765 4XX (free, 24/7)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCalledPlaceholder('Text support 85XXX [placeholder: check locally]')}
          className="flex flex-col items-start gap-2 rounded-2xl border border-pistachio bg-white p-4 text-left shadow-card transition hover:border-forest hover:bg-pistachio-wash"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-forest-deep">
            <MessageCircle className="h-4 w-4 text-forest" aria-hidden="true" />
            Prefer texting instead of calling?
          </span>
          <span className="text-xs text-forest-muted">
            Text support: text HELP to 85XXX
          </span>
        </button>
      </div>

      <p className="mt-3 rounded-2xl border border-rose-border bg-white p-3.5 text-sm font-semibold text-rose-ink">
        If you are in immediate danger, call 999 (emergency services).{' '}
        <span className="rounded-md border border-dashed border-butter-ink bg-butter-wash px-2 py-0.5 text-xs font-semibold text-butter-ink">
          [add your institution&apos;s verified contacts]
        </span>
      </p>

      {calledPlaceholder && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-pistachio bg-pistachio-wash p-4 text-sm text-pistachio-ink"
        >
          Simulated connection preview: opening <strong>{calledPlaceholder}</strong>. In a live
          deployment, this launches your phone or SMS app directly with your local service number.
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 border-t border-rose-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-xs font-medium text-rose-ink">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          <span>Duty team alert created · Same-day human outreach active</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onOpenSelfHelp('tips')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-4 py-2.5 text-xs font-semibold text-cream transition hover:bg-forest-hover"
          >
            <Sparkles className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
            Open gentle breathing & grounding
          </button>
          <button
            type="button"
            onClick={onConfirmSafeForNow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-eucalyptus-input bg-white px-4 py-2.5 text-xs font-semibold text-forest-deep transition hover:bg-cream-linen"
          >
            I'm fine for now
          </button>
        </div>
      </div>
    </section>
  );
};

