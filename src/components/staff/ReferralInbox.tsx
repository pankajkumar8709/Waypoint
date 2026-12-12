import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Inbox, Quote, Send, X } from 'lucide-react';
import { ConsentBasis, Referral } from '../../types/waypoint';
import { useWaypointStore } from '../../store/useWaypointStore';
import { canReadHandoverNote } from '../../engine/careTeam';
import { teamShortName } from './RoleSwitcher';
import { formatShortDate, isOnCase } from './caseShared';

const BASIS: Record<ConsentBasis, { label: string; style: string }> = {
  student_consent: { label: 'Shared with student consent', style: 'bg-pistachio-wash text-pistachio-ink border-pistachio' },
  necessary: { label: 'Necessary to keep them safe or supported', style: 'bg-lavender-wash text-lavender-ink border-lavender-border' },
  emergency: { label: 'Emergency access', style: 'bg-rose-wash text-rose-ink border-rose-border' },
};

const STATUS: Record<Referral['status'], { label: string; style: string }> = {
  pending: { label: 'Waiting for reply', style: 'bg-butter-wash text-butter-ink border-butter-border' },
  accepted: { label: 'Accepted', style: 'bg-pistachio-wash text-pistachio-ink border-pistachio' },
  declined: { label: 'Declined', style: 'bg-terracotta-wash text-terracotta-ink border-terracotta-border' },
  withdrawn: { label: 'Withdrawn by student', style: 'bg-cream-linen text-forest-deep border-cream-border' },
};

const fmt = formatShortDate;

const Pill: React.FC<{ style: string; children: React.ReactNode }> = ({ style, children }) => (
  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
    {children}
  </span>
);

export const ReferralInbox: React.FC = () => {
  const { referrals, cases, activeStaff, respondToReferral, setSelectedStaffCaseId, setStaffSubTab, simulatedNow, getViewForActiveStaff } =
    useWaypointStore();
  const [decliningId, setDecliningId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const team = activeStaff?.team;
  const received = useMemo(
    () =>
      referrals
        .filter((r) => r.toTeam === team)
        .sort((a, b) => {
          if ((a.status === 'pending') !== (b.status === 'pending')) return a.status === 'pending' ? -1 : 1;
          return b.createdAt.localeCompare(a.createdAt);
        }),
    [referrals, team],
  );
  const sent = useMemo(
    () => referrals.filter((r) => r.fromTeam === team).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [referrals, team],
  );

  const firstName = (caseId: string): string =>
    (cases.find((c) => c.id === caseId)?.name ?? 'The student').split(/\s+/)[0];

  const possessive = (r: Referral): string => {
    const caseId = r.caseId;
    const p = (cases.find((c) => c.id === caseId)?.pronouns ?? '').toLowerCase();
    if (p.startsWith('she')) return 'her';
    if (p.startsWith('he')) return 'his';
    // No pronouns on file: follow the wording of the handover note itself.
    if (!p && /\b(she|her)\b/i.test(r.handoverNote)) return 'her';
    if (!p && /\b(he|his)\b/i.test(r.handoverNote)) return 'his';
    return 'their';
  };

  /** Withdrawn is either the student revoking sharing or the case being closed; say which. */
  const caseClosed = (caseId: string): boolean => {
    const rc = cases.find((x) => x.id === caseId);
    return !!rc && (!!rc.closure || rc.status === 'resolved');
  };
  const statusOf = (r: Referral): { label: string; style: string } =>
    r.status === 'withdrawn' && caseClosed(r.caseId)
      ? { label: 'Withdrawn: case closed', style: STATUS.withdrawn.style }
      : STATUS[r.status];

  /** 'Open case' only where the viewer's team still has a seat (or an emergency grant) on the case. */
  const canOpen = (caseId: string): boolean => isOnCase(getViewForActiveStaff(caseId));

  const openCase = (caseId: string) => {
    setSelectedStaffCaseId(caseId);
    setStaffSubTab('queue');
  };

  const accept = (r: Referral) => {
    setResult(respondToReferral(r.id, 'accept'));
    setDecliningId(null);
  };

  const submitDecline = (r: Referral) => {
    const reason = (reasons[r.id] ?? '').trim();
    if (!reason) {
      setFormError(r.id);
      return;
    }
    setFormError(null);
    const res = respondToReferral(r.id, 'decline', reason);
    setResult(res);
    if (res.ok) setDecliningId(null);
  };

  const pendingCount = received.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div aria-live="polite" role="status" className="min-h-0">
        {result && (
          <p
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
              result.ok
                ? 'border-pistachio bg-pistachio-wash text-pistachio-ink'
                : 'border-terracotta-border bg-terracotta-wash text-terracotta-ink'
            }`}
          >
            {result.message}
          </p>
        )}
      </div>

      <section aria-labelledby="inbox-received" className="space-y-3">
        <h2 id="inbox-received" className="font-serif text-xl font-semibold text-forest-deep">
          Referrals to {team ? teamShortName(team) : 'your team'}
          {pendingCount > 0 && (
            <span className="ml-2 text-sm font-sans font-semibold text-forest-muted">({pendingCount} to answer)</span>
          )}
        </h2>

        {received.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-white p-8 text-center">
            <Inbox className="mx-auto h-6 w-6 text-forest-muted" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-forest-deep">Nothing waiting for your team</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-forest-muted">
              When another team refers a student to {team ? teamShortName(team) : 'your team'}, it appears here with the
              reason, the basis for sharing and a handover note, so the student does not have to explain again.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {received.map((r) => {
              const name = firstName(r.caseId);
              const pending = r.status === 'pending';
              const declining = decliningId === r.id;
              const withdrawn = r.status === 'withdrawn';
              const closedCase = withdrawn && caseClosed(r.caseId);
              const rc = cases.find((x) => x.id === r.caseId);
              const noteReadable = !withdrawn && !!rc && !!activeStaff && canReadHandoverNote(rc, r, activeStaff, simulatedNow);
              return (
                <li
                  key={r.id}
                  className={`rounded-3xl border bg-white p-5 shadow-card ${
                    pending ? 'border-forest/40' : 'border-cream-border'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-forest-deep">
                        {name}
                        <span className="mx-2 inline-flex items-center gap-1 font-medium text-forest-muted">
                          {teamShortName(r.fromTeam)}
                          <ArrowRight className="h-3 w-3" aria-label="to" />
                          {teamShortName(r.toTeam)}
                        </span>
                      </p>
                      <p className="text-xs text-forest-muted">
                        From {r.fromStaffName} · {fmt(r.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Pill style={BASIS[r.consentBasis].style}>
                        {withdrawn && r.consentBasis === 'student_consent'
                          ? 'Student consent (withdrawn)'
                          : BASIS[r.consentBasis].label}
                      </Pill>
                      {!pending && <Pill style={statusOf(r).style}>{statusOf(r).label}</Pill>}
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-forest-deep">
                    <span className="font-semibold">Why: </span>
                    {r.reason}
                  </p>

                  {noteReadable ? (
                    <figure className="mt-3 rounded-2xl border-l-4 border-eucalyptus bg-eucalyptus-wash p-4">
                      <Quote className="h-4 w-4 text-forest-muted" aria-hidden="true" />
                      <blockquote className="mt-1 text-sm leading-relaxed text-forest-deep">{r.handoverNote}</blockquote>
                      <figcaption className="mt-2 text-xs font-semibold text-forest">
                        {name} will not need to repeat {possessive(r)} story.
                      </figcaption>
                    </figure>
                  ) : (
                    <p className="mt-3 rounded-2xl border border-dashed border-cream-border bg-cream-linen p-4 text-sm text-forest-deep">
                      {closedCase
                        ? 'The case was closed, so the note is no longer available.'
                        : withdrawn
                          ? `${name} withdrew sharing; the note is no longer available.`
                          : 'The handover note is private to the teams involved.'}
                    </p>
                  )}

                  {withdrawn && (
                    <p className="mt-3 text-sm text-forest-muted">
                      {closedCase
                        ? 'This referral can no longer be accepted because the case is closed.'
                        : `This referral can no longer be accepted because ${name} withdrew sharing.`}
                    </p>
                  )}
                  {pending ? (
                    <div className="mt-4">
                      {declining ? (
                        <div className="space-y-2">
                          <label htmlFor={`decline-${r.id}`} className="block text-sm font-semibold text-forest-deep">
                            Reason for declining (required)
                          </label>
                          <textarea
                            id={`decline-${r.id}`}
                            rows={3}
                            value={reasons[r.id] ?? ''}
                            onChange={(e) => setReasons((p) => ({ ...p, [r.id]: e.target.value }))}
                            aria-invalid={formError === r.id}
                            aria-describedby={formError === r.id ? `decline-err-${r.id}` : undefined}
                            className="w-full rounded-xl border border-eucalyptus-input bg-white p-3 text-sm text-forest-deep"
                          />
                          {formError === r.id && (
                            <p id={`decline-err-${r.id}`} role="alert" className="text-xs font-semibold text-terracotta-ink">
                              Add a short reason so the referring team knows what to do next.
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => submitDecline(r)}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-terracotta-cta px-4 text-sm font-semibold text-white hover:bg-terracotta-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                              Confirm decline
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDecliningId(null);
                                setFormError(null);
                              }}
                              className="min-h-[44px] rounded-xl border border-eucalyptus-input bg-cream-linen px-4 text-sm font-semibold text-forest-deep hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => accept(r)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-forest px-5 text-sm font-semibold text-cream hover:bg-forest-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                          >
                            <Check className="h-4 w-4 text-butter" aria-hidden="true" />
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDecliningId(r.id);
                              setResult(null);
                            }}
                            className="min-h-[44px] rounded-xl border border-eucalyptus-input bg-cream-linen px-5 text-sm font-semibold text-forest-deep hover:bg-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                          >
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-forest-muted">
                      {r.respondedByName && !withdrawn && (
                        <span>
                          {statusOf(r).label} by {r.respondedByName}
                          {r.respondedAt ? ` · ${fmt(r.respondedAt)}` : ''}
                        </span>
                      )}
                      {r.declineReason && <span>Reason: {r.declineReason}</span>}
                      {canOpen(r.caseId) && (
                        <button
                          type="button"
                          onClick={() => openCase(r.caseId)}
                          className="inline-flex min-h-[44px] items-center font-semibold text-forest underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                        >
                          Open case
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="inbox-sent" className="space-y-3">
        <h2 id="inbox-sent" className="font-serif text-xl font-semibold text-forest-deep">
          Sent by {team ? teamShortName(team) : 'your team'}
        </h2>
        {sent.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-cream-border bg-white p-6 text-center">
            <Send className="mx-auto h-5 w-5 text-forest-muted" aria-hidden="true" />
            <p className="mt-2 text-sm text-forest-muted">
              Referrals your team sends to other teams show up here, so you can follow each one without chasing.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-cream-border rounded-3xl border border-cream-border bg-white shadow-card">
            {sent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-forest-deep">
                    {firstName(r.caseId)}
                    <span className="mx-2 font-medium text-forest-muted">to {teamShortName(r.toTeam)}</span>
                  </p>
                  <p className="text-xs text-forest-muted">
                    {fmt(r.createdAt)} · {r.reason}
                    {r.declineReason ? ` · Declined: ${r.declineReason}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Pill style={statusOf(r).style}>{statusOf(r).label}</Pill>
                  {canOpen(r.caseId) && (
                    <button
                      type="button"
                      onClick={() => openCase(r.caseId)}
                      className="min-h-[44px] px-2 text-xs font-semibold text-forest underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                    >
                      Open case
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
