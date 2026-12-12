/**
 * Shared building blocks for the staff case workspace: team visual identity, date wording,
 * the aria-live action status and an accessible modal. No store access here.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Accessibility,
  BookOpen,
  Briefcase,
  Cog,
  GraduationCap,
  Globe,
  HeartHandshake,
  Home,
  Leaf,
  LucideIcon,
  Sprout,
  Stethoscope,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { DepartmentId, StaffCaseView, StudentCase, TimelineEvent } from '../../types/waypoint';
import type { ActionResult } from '../../store/useWaypointStore';

/* ---------- teams ---------- */

export interface TeamVisual {
  Icon: LucideIcon;
  /** Soft chip: wash background, ink text, border. All pairs meet 4.5:1. */
  chip: string;
  /** Solid-ish marker: wash background, ink icon, thicker border. */
  marker: string;
}

const T = (Icon: LucideIcon, wash: string, ink: string, border: string): TeamVisual => ({
  Icon,
  chip: `${wash} ${ink} ${border}`,
  marker: `${wash} ${ink} ${border}`,
});

export const TEAM_VISUAL: Record<DepartmentId, TeamVisual> = {
  counselling: T(HeartHandshake, 'bg-lavender-wash', 'text-lavender-ink', 'border-lavender-border'),
  academic: T(GraduationCap, 'bg-pistachio-wash', 'text-pistachio-ink', 'border-pistachio'),
  financial: T(Wallet, 'bg-butter-wash', 'text-butter-ink', 'border-butter-border'),
  disability: T(Accessibility, 'bg-eucalyptus-wash', 'text-forest-deep', 'border-eucalyptus'),
  peer_support: T(Users, 'bg-terracotta-wash', 'text-terracotta-ink', 'border-terracotta-border'),
  workshops: T(Sprout, 'bg-rose-wash', 'text-rose-ink', 'border-rose-border'),
  residence: T(Home, 'bg-eucalyptus-wash', 'text-forest-deep', 'border-eucalyptus'),
  health: T(Stethoscope, 'bg-rose-wash', 'text-rose-ink', 'border-rose-border'),
  career: T(Briefcase, 'bg-butter-wash', 'text-butter-ink', 'border-butter-border'),
  international: T(Globe, 'bg-lavender-wash', 'text-lavender-ink', 'border-lavender-border'),
  chaplaincy: T(Leaf, 'bg-pistachio-wash', 'text-pistachio-ink', 'border-pistachio'),
  study_skills: T(BookOpen, 'bg-terracotta-wash', 'text-terracotta-ink', 'border-terracotta-border'),
};

const STUDENT_VISUAL: TeamVisual = T(User, 'bg-white', 'text-forest-deep', 'border-forest-muted border-dashed');
const SYSTEM_VISUAL: TeamVisual = T(Cog, 'bg-cream-linen', 'text-forest-deep', 'border-cream-border');

export function visualFor(team: TimelineEvent['team']): TeamVisual {
  if (team === 'student') return STUDENT_VISUAL;
  if (team === 'system') return SYSTEM_VISUAL;
  return TEAM_VISUAL[team] ?? SYSTEM_VISUAL;
}

export function teamName(team: string): string {
  return DEPARTMENTS_META.find((d) => d.id === team)?.name ?? team;
}

export function teamShort(team: string): string {
  return DEPARTMENTS_META.find((d) => d.id === team)?.shortName ?? team;
}

export function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || 'The student';
}

/** 'her' / 'his' / 'their', from the pronouns the student gave us. */
export function possessive(c: { pronouns?: string }): string {
  const p = (c.pronouns ?? '').toLowerCase();
  if (p.startsWith('she')) return 'her';
  if (p.startsWith('he')) return 'his';
  return 'their';
}

export function initials(name: string): string {
  const parts = name.replace(/^Dr\.?\s+/i, '').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Team name with its icon, always text + icon + colour. */
export const TeamChip: React.FC<{ team: TimelineEvent['team']; short?: boolean; className?: string }> = ({
  team,
  short,
  className = '',
}) => {
  const v = visualFor(team);
  const label = team === 'student' ? 'Student' : team === 'system' ? 'Waypoint' : short ? teamShort(team) : teamName(team);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${v.chip} ${className}`}
    >
      <v.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
};

/** Initials with dots ('E.V.') for viewers whose team is not on the case: enough to recognise, not enough to identify. */
export function dottedInitials(name: string): string {
  const i = initials(name);
  return i ? `${i.split('').join('.')}.` : '?';
}

/* ---------- access helpers (minimum necessary) ---------- */

/** The viewer's team is on the case (any non-declined involvement) or holds a live emergency grant. */
export function isOnCase(view: StaffCaseView | null | undefined): boolean {
  return !!view && (view.involvedAs !== 'none' || view.emergencyAccessActive);
}

export function hasOpenField(view: StaffCaseView | null | undefined): boolean {
  return !!view && Object.values(view.fieldAccess).some(Boolean);
}

export function leadOf(c: StudentCase) {
  return c.involvements.find((i) => i.role === 'lead' && i.status !== 'declined');
}

/** True when the lead team's own staff would currently see no passport field (the student withdrew consent for it). */
export function leadConsentWithdrawn(c: StudentCase): boolean {
  const lead = leadOf(c);
  if (!lead || c.closure || c.status === 'resolved') return false;
  const consent = c.consentByDepartment[lead.team];
  return !consent?.enabled || consent.sharedFields.length === 0;
}

export function leadWithdrawnNote(c: StudentCase): string | null {
  const lead = leadOf(c);
  if (!lead || !leadConsentWithdrawn(c)) return null;
  return `Consent for ${teamShort(lead.team)} was withdrawn; ask ${firstNameOf(c.name)} or transfer the lead`;
}

/** Closure outcome, reason and follow-up are for the lead team, anyone with an open field, or care-team members. */
export function canSeeClosureDetail(c: StudentCase, view: StaffCaseView, staffTeam: DepartmentId): boolean {
  return leadOf(c)?.team === staffTeam || hasOpenField(view) || view.involvedAs !== 'none';
}

/* ---------- one designed empty / denied state ---------- */

/** Diagonal hatch so "locked" reads as a deliberate redaction, not as missing data. */
export const HATCH: React.CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(135deg, rgba(35,75,60,0.10) 0, rgba(35,75,60,0.10) 6px, rgba(35,75,60,0.03) 6px, rgba(35,75,60,0.03) 12px)',
};

/** Hatched panel, icon, a title, one line of explanation and at most one clear action. */
export const NoticePanel: React.FC<{
  Icon: LucideIcon;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  headingLevel?: 'h2' | 'h3' | 'h4';
}> = ({ Icon, title, children, action, className = '', headingLevel = 'h2' }) => {
  const Heading = headingLevel;
  return (
    <div
      style={HATCH}
      className={`flex flex-col items-center rounded-2xl border border-dashed border-eucalyptus-input bg-cream-linen px-5 py-10 text-center ${className}`}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-eucalyptus-input bg-white text-forest shadow-card" aria-hidden="true">
        <Icon className="h-6 w-6" />
      </span>
      <Heading className="mt-3 font-serif text-xl font-semibold text-forest-deep">{title}</Heading>
      <p className="mt-1 max-w-sm text-sm text-forest-deep">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
/* ---------- time wording ---------- */

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function dayDiff(iso: string, now: string): number {
  return Math.round((startOfDay(new Date(iso)) - startOfDay(new Date(now))) / 86_400_000);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function relativeDay(iso: string, now: string): string {
  const d = dayDiff(iso, now);
  if (d === 0) return 'Today';
  if (d === -1) return 'Yesterday';
  if (d === 1) return 'Tomorrow';
  if (d < 0 && d >= -6) return `${-d} days ago`;
  if (d > 1 && d <= 6) return `In ${d} days`;
  return formatShortDate(iso);
}

export function dueLabel(iso: string, now: string): { text: string; overdue: boolean } {
  const overdue = new Date(iso).getTime() < new Date(now).getTime();
  const d = dayDiff(iso, now);
  if (overdue) {
    return { overdue, text: d === 0 ? 'Overdue (was due earlier today)' : `Overdue by ${-d} ${-d === 1 ? 'day' : 'days'}` };
  }
  if (d === 0) return { overdue, text: `Due today, ${formatTime(iso)}` };
  if (d === 1) return { overdue, text: 'Due tomorrow' };
  return { overdue, text: `Due in ${d} days (${formatShortDate(iso)})` };
}

/* ---------- action status (aria-live) ---------- */

export function useActionStatus(): [ActionResult | null, (r: ActionResult) => ActionResult, () => void] {
  const [status, setStatus] = useState<ActionResult | null>(null);
  const report = useCallback((r: ActionResult) => {
    setStatus(r);
    return r;
  }, []);
  const clear = useCallback(() => setStatus(null), []);
  return [status, report, clear];
}

/** Always mounted so screen readers announce changes. Failures are shown warmly, not as alarms. */
export const ActionStatus: React.FC<{ status: ActionResult | null; className?: string }> = ({
  status,
  className = '',
}) => (
  <div role="status" aria-live="polite" className={className}>
    {status && (
      <p
        className={`rounded-xl border px-3 py-2 text-sm font-medium ${
          status.ok
            ? 'border-pistachio bg-pistachio-wash text-pistachio-ink'
            : 'border-butter-border bg-butter-wash text-butter-ink'
        }`}
      >
        {status.message}
      </p>
    )}
  </div>
);

/* ---------- shared class names ---------- */

export const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';

export const BTN_PRIMARY = `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-forest px-4 py-2 text-sm font-semibold text-cream shadow-card transition-colors hover:bg-forest-hover disabled:cursor-not-allowed disabled:bg-cream-border disabled:text-forest-muted disabled:shadow-none ${FOCUS}`;
export const BTN_SECONDARY = `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-eucalyptus-input bg-white px-4 py-2 text-sm font-semibold text-forest-deep transition-colors hover:bg-eucalyptus-wash disabled:cursor-not-allowed disabled:border-cream-border disabled:text-forest-muted ${FOCUS}`;
export const BTN_WARM = `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-terracotta-cta px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-terracotta-hover disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS}`;
export const BTN_QUIET = `inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-forest transition-colors hover:bg-eucalyptus-wash disabled:cursor-not-allowed disabled:text-forest-muted ${FOCUS}`;
export const INPUT = `w-full rounded-xl border border-eucalyptus-input bg-white px-3 py-2 text-sm text-forest-deep placeholder:text-forest-subtle ${FOCUS}`;
export const CARD = 'rounded-2xl border border-cream-border bg-white p-4 shadow-card sm:p-5';
export const H3 = 'font-serif text-lg font-semibold text-forest-deep';

/* ---------- accessible modal ---------- */

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  /** Buttons that stay visible below the scrolling body. */
  footer?: React.ReactNode;
  /** If the element that opened the dialog is gone on close, focus this id instead of dropping to <body>. */
  fallbackFocusId?: string;
}

/** Focus trap, Esc to close, focus returns to the opener, background scroll locked. */
export const Modal: React.FC<ModalProps> = ({ open, onClose, title, description, children, footer, fallbackFocusId }) => {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const fallbackRef = useRef(fallbackFocusId);
  fallbackRef.current = fallbackFocusId;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const focusables = () => (panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : []);
    // Focus the first field rather than the close button, so typing can start straight away.
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? panel;
    first?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === firstEl || !panel?.contains(active))) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && (active === lastEl || !panel?.contains(active))) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus();
      else {
        const fb = fallbackRef.current ? document.getElementById(fallbackRef.current) : null;
        fb?.focus();
      }
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest-deep/50 p-0 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className="flex max-h-[92vh] max-h-[92dvh] w-full max-w-xl flex-col rounded-t-3xl border border-cream-border bg-cream shadow-editorial sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-7">
          <div>
            <h2 id={titleId} className="font-serif text-2xl font-semibold text-forest-deep">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-sm text-forest-muted">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className={`-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-forest-deep hover:bg-eucalyptus-wash ${FOCUS}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-5 pb-1 sm:px-7">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-cream-border px-5 py-3 sm:px-7">{footer}</div>}
        {!footer && <div className="pb-4 sm:pb-6" />}
      </div>
    </div>,
    document.body
  );
};
