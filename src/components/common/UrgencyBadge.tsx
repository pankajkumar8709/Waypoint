import React from 'react';
import { TRIAGE_RULES_CONFIG } from '../../config/triageRules';
import { UrgencyTier } from '../../types/waypoint';

interface UrgencyBadgeProps {
  urgency: UrgencyTier;
  context?: 'student' | 'staff';
}

const STYLE_MAP: Record<UrgencyTier, string> = {
  mild: 'bg-pistachio-wash text-pistachio-ink border-pistachio',
  moderate: 'bg-lavender-wash text-lavender-ink border-lavender-border',
  severe: 'bg-terracotta-wash text-terracotta-ink border-terracotta-border',
  safety: 'bg-rose-wash text-rose-ink border-rose-border',
};

const DOT_MAP: Record<UrgencyTier, string> = {
  mild: 'bg-forest',
  moderate: 'bg-lavender-cta',
  severe: 'bg-terracotta-cta',
  safety: 'bg-rose-ink',
};

export const UrgencyBadge: React.FC<UrgencyBadgeProps> = ({ urgency, context = 'staff' }) => {
  const meta = TRIAGE_RULES_CONFIG.tierLabels[urgency];
  const label = context === 'student' ? meta.title : meta.staffBadge;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${STYLE_MAP[urgency]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[urgency]}`} />
      {label}
    </span>
  );
};
