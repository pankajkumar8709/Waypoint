import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { calculateWaitTimeModel } from '../../engine/simulator';
import { useWaypointStore } from '../../store/useWaypointStore';

export const WaitTimeSimulator: React.FC = () => {
  const { simulatorParams, setSimulatorParams } = useWaypointStore();

  const result = useMemo(() => calculateWaitTimeModel(simulatorParams), [simulatorParams]);

  const maxChartDays = Math.max(25, result.baselineWaitDays + 3);
  const baselineWidthPct = Math.min(100, Math.round((result.baselineWaitDays / maxChartDays) * 100));
  const improvedWidthPct = Math.min(100, Math.round((result.improvedWaitDays / maxChartDays) * 100));

  return (
    <section
      aria-label="Wait-time simulator"
      className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-butter-wash border border-butter-border px-3 py-1 text-xs font-semibold text-butter-ink">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Wait-Time Impact Simulator
          </span>
          <h2 className="mt-2.5 font-serif text-2xl font-semibold text-forest-deep sm:text-3xl">
            Same counsellors, shorter wait (illustrative)
          </h2>
          <p className="mt-1 text-sm text-forest-muted">
            Adjust capacity and referral demand to see how Smart Backfill and Stepped-Care Routing
            change the modelled wait. The numbers rest on illustrative assumptions, not measured results.
          </p>
        </div>

        <div className="rounded-2xl border border-pistachio bg-pistachio-wash px-5 py-3.5 text-right shadow-card">
          <div className="text-xs font-medium text-pistachio-ink">Average wait drops</div>
          <div className="font-serif text-2xl font-semibold tabular-nums text-forest-deep">
            {result.baselineWaitDays}d → {result.improvedWaitDays}d
          </div>
          <div className="text-xs font-semibold text-pistachio-ink tabular-nums">
            {result.daysSaved} days faster ({result.percentReduction}% reduction)
          </div>
          <p className="mt-1.5 text-xs font-semibold text-forest-deep">
            Illustrative model with invented parameters, not a prediction.
          </p>
        </div>
      </div>

      {/* Visual Bar Comparison Chart */}
      <div className="mt-6 rounded-2xl border border-cream-border bg-cream/60 p-5">
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-forest-deep">
              <span>
                Baseline (fragmented teams, no backfill · {simulatorParams.counsellorsCount}{' '}
                counsellors)
              </span>
              <span className="text-terracotta-ink tabular-nums">
                {result.baselineWaitDays} days (~{(result.baselineWaitDays / 7).toFixed(1)} wks)
              </span>
            </div>
            <div className="mt-1.5 h-7 w-full overflow-hidden rounded-full bg-cream-linen">
              <div
                className="flex h-full items-center justify-end rounded-full bg-terracotta-cta px-3 text-xs font-bold text-white transition-all duration-300"
                style={{ width: `${Math.max(12, baselineWidthPct)}%` }}
              >
                {result.baselineWaitDays}d
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-forest-deep">
              <span>
                Waypoint (same {simulatorParams.counsellorsCount} counsellors + enabled features)
              </span>
              <span className="text-pistachio-ink tabular-nums">
                {result.improvedWaitDays} days (~{(result.improvedWaitDays / 7).toFixed(1)} wks)
              </span>
            </div>
            <div className="mt-1.5 h-7 w-full overflow-hidden rounded-full bg-cream-linen">
              <div
                className="flex h-full items-center justify-end rounded-full bg-forest px-3 text-xs font-bold text-butter transition-all duration-300"
                style={{ width: `${Math.max(10, improvedWidthPct)}%` }}
              >
                {result.improvedWaitDays}d
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5 border-t border-cream-border pt-4 text-center text-xs">
          <div className="rounded-xl bg-cream-linen p-3">
            <div className="text-forest-muted">Weekly Counsellor Slots</div>
            <div className="mt-0.5 font-semibold text-forest-deep tabular-nums">
              {result.weeklyCounsellorCapacity} slots
            </div>
          </div>
          <div className="rounded-xl bg-pistachio-wash p-3">
            <div className="text-pistachio-ink">Slots Recovered via Backfill</div>
            <div className="mt-0.5 font-semibold text-forest-deep tabular-nums">
              +{result.effectiveSlotsRecovered}/wk
            </div>
          </div>
          <div className="rounded-xl bg-lavender-wash p-3">
            <div className="text-lavender-ink">1-to-1 Demand After Triage</div>
            <div className="mt-0.5 font-semibold text-forest-deep tabular-nums">
              {result.weeklyCounsellorDemandImproved} / {result.weeklyCounsellorDemandBaseline}
            </div>
          </div>
        </div>
      </div>

      {/* Sliders & Toggles */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-cream-border bg-cream-linen p-4 sm:p-5">
          <div>
            <div className="flex justify-between text-xs font-semibold text-forest-deep">
              <label htmlFor="sim-counsellors">Counsellors on roster</label>
              <span className="tabular-nums">{simulatorParams.counsellorsCount}</span>
            </div>
            <input
              id="sim-counsellors"
              type="range"
              min={3}
              max={12}
              value={simulatorParams.counsellorsCount}
              onChange={(e) =>
                setSimulatorParams((p) => ({ ...p, counsellorsCount: Number(e.target.value) }))
              }
              className="mt-1.5 w-full accent-forest"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-forest-deep">
              <label htmlFor="sim-referrals">Weekly student referrals</label>
              <span className="tabular-nums">{simulatorParams.weeklyReferrals} / week</span>
            </div>
            <input
              id="sim-referrals"
              type="range"
              min={60}
              max={180}
              step={2}
              value={simulatorParams.weeklyReferrals}
              onChange={(e) =>
                setSimulatorParams((p) => ({ ...p, weeklyReferrals: Number(e.target.value) }))
              }
              className="mt-1.5 w-full accent-forest"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-forest-deep">
              <label htmlFor="sim-cancel">Cancellation & no-show rate</label>
              <span className="tabular-nums">{simulatorParams.cancellationRatePct}%</span>
            </div>
            <input
              id="sim-cancel"
              type="range"
              min={0}
              max={30}
              value={simulatorParams.cancellationRatePct}
              onChange={(e) =>
                setSimulatorParams((p) => ({
                  ...p,
                  cancellationRatePct: Number(e.target.value),
                }))
              }
              className="mt-1.5 w-full accent-forest"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-cream-border bg-cream-linen p-4 sm:p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-forest-muted">
            Waypoint Interventions
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-pistachio bg-pistachio-wash p-3.5">
            <div>
              <div className="text-sm font-semibold text-forest-deep">Smart Slot Backfill</div>
              <p className="text-xs text-forest-muted">
                Automatically offers cancelled slots to the highest-urgency waiting student.
              </p>
            </div>
            <input
              type="checkbox"
              checked={simulatorParams.backfillEnabled}
              onChange={(e) =>
                setSimulatorParams((p) => ({ ...p, backfillEnabled: e.target.checked }))
              }
              className="mt-1 h-4 w-4 accent-forest"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-lavender-border bg-lavender-wash p-3.5">
            <div>
              <div className="text-sm font-semibold text-forest-deep">Stepped-Care Routing</div>
              <p className="text-xs text-forest-muted">
                Matches mild & practical needs to peer mentors, workshops, or advisors first.
              </p>
            </div>
            <input
              type="checkbox"
              checked={simulatorParams.steppedCareEnabled}
              onChange={(e) =>
                setSimulatorParams((p) => ({ ...p, steppedCareEnabled: e.target.checked }))
              }
              className="mt-1 h-4 w-4 accent-lavender-cta"
            />
          </label>
        </div>
      </div>

      {/* Transparent Model Assumptions */}
     
    </section>
  );
};
