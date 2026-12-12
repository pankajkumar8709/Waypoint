import React from 'react';
import { AlertCircle, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { useWaypointStore } from '../../store/useWaypointStore';

export const TriageRuleViewer: React.FC = () => {
  const { rulesConfig, toggleClinicianRuleApproval } = useWaypointStore();

  const isApproved = rulesConfig.clinicianReviewStatus === 'reviewed_for_pilot';

  return (
    <div className="space-y-5">
      {/* Clinician Review Notice — Butter Wash Editorial Banner */}
      <div className="rounded-3xl border border-butter-border bg-butter-wash p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-butter-ink" aria-hidden="true" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-forest-deep sm:text-2xl">
                How We Decide — Transparent Triage Rules (v{rulesConfig.version})
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-forest-deep/85">
                <strong>Clinician review required before real-world use.</strong> All urgency
                scoring, stepped-care routing, and safety overrides are 100% deterministic
                rules defined in <code className="rounded bg-white px-1.5 py-0.5">src/config/triageRules.ts</code>{' '}
                (no black-box AI).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleClinicianRuleApproval}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              isApproved
                ? 'bg-forest text-cream hover:bg-forest-hover'
                : 'border border-terracotta-border bg-white text-terracotta-ink hover:bg-terracotta-wash'
            }`}
          >
            {isApproved ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-pistachio" aria-hidden="true" />
                Pilot review signed off
              </>
            ) : (
              <>
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                Pending review (click to sign off)
              </>
            )}
          </button>
        </div>
        <p className="mt-2 text-[11px] font-medium text-butter-ink">
          Governance contact: {rulesConfig.clinicianReviewerName} · Updated {rulesConfig.lastUpdated}
        </p>
      </div>

      {/* Scoring Weights & Thresholds */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card">
          <h3 className="font-serif text-lg font-semibold text-forest-deep">
            1. Rule-Based Weights (Max 15 pts)
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-forest-deep">
            <li className="flex justify-between rounded-xl border border-cream-border bg-white px-3.5 py-2.5">
              <span>Mood & emotional energy (0–3)</span>
              <strong>× {rulesConfig.weights.mood}</strong>
            </li>
            <li className="flex justify-between rounded-xl border border-cream-border bg-white px-3.5 py-2.5">
              <span>Sleep disruption (0–3)</span>
              <strong>× {rulesConfig.weights.sleep}</strong>
            </li>
            <li className="flex justify-between rounded-xl border border-cream-border bg-white px-3.5 py-2.5">
              <span>Everyday coping load (0–3)</span>
              <strong>× {rulesConfig.weights.coping} (weighted higher)</strong>
            </li>
            <li className="flex justify-between rounded-xl border border-cream-border bg-white px-3.5 py-2.5">
              <span>Duration (0–3)</span>
              <strong>× {rulesConfig.weights.duration}</strong>
            </li>
            <li className="flex justify-between rounded-xl border border-cream-border bg-white px-3.5 py-2.5">
              <span>
                Multi-department overlap ({rulesConfig.weights.multiTopicBonusThreshold}+ areas)
              </span>
              <strong>+ {rulesConfig.weights.multiTopicBonusPoints} pts</strong>
            </li>
          </ul>
        </section>

        <section className="rounded-3xl border border-cream-border bg-white p-6 shadow-card">
          <h3 className="font-serif text-lg font-semibold text-forest-deep">
            2. Tier Thresholds & Safety Override
          </h3>
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="rounded-xl border border-pistachio bg-pistachio-wash p-3">
              <div className="font-semibold text-pistachio-ink">
                Mild (0 to {rulesConfig.thresholds.mildMaxScore} pts)
              </div>
              <p className="mt-0.5 text-forest-deep/85">{rulesConfig.tierLabels.mild.summary}</p>
            </div>
            <div className="rounded-xl border border-lavender-border bg-lavender-wash p-3">
              <div className="font-semibold text-lavender-ink">
                Moderate ({rulesConfig.thresholds.mildMaxScore + 0.5} to{' '}
                {rulesConfig.thresholds.moderateMaxScore} pts)
              </div>
              <p className="mt-0.5 text-forest-deep/85">{rulesConfig.tierLabels.moderate.summary}</p>
            </div>
            <div className="rounded-xl border border-terracotta-border bg-terracotta-wash p-3">
              <div className="font-semibold text-terracotta-ink">
                Priority Support / Severe (&gt; {rulesConfig.thresholds.moderateMaxScore} pts)
              </div>
              <p className="mt-0.5 text-forest-deep/85">{rulesConfig.tierLabels.severe.summary}</p>
            </div>
            <div className="rounded-xl border border-rose-border bg-rose-wash p-3">
              <div className="flex items-center gap-1.5 font-semibold text-rose-ink">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Safety Override (Overrides all scores)
              </div>
              <p className="mt-0.5 text-forest-deep/85">{rulesConfig.safetyOverride.actionDescription}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Stepped-Care Routing Matrix */}
      <section className="rounded-3xl border border-cream-border bg-cream-linen p-6 shadow-card">
        <h3 className="font-serif text-lg font-semibold text-forest-deep">
          3. Stepped-Care Department Routing Map
        </h3>
        <p className="mt-1 text-xs text-forest-muted">
          Routes light and practical needs to peer mentors, workshops, or specialist advisors so
          1-to-1 counsellor slots stay open for higher-need students.
        </p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {Object.entries(rulesConfig.steppedCareMapping.moderateTopicToTeam).map(
            ([topic, deptId]) => {
              const deptName = DEPARTMENTS_META.find((d) => d.id === deptId)?.name ?? deptId;
              return (
                <div key={topic} className="rounded-xl border border-cream-border bg-white p-3.5 text-xs">
                  <div className="text-forest-muted">Topic: {topic.replace(/_/g, ' ')}</div>
                  <div className="mt-0.5 font-semibold text-forest-deep">→ {deptName}</div>
                </div>
              );
            }
          )}
        </div>
      </section>
    </div>
  );
};
