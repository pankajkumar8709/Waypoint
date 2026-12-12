import React from 'react';
import { Clock, Columns2, SlidersHorizontal, UserCheck, Users } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { RoleView, useWaypointStore } from '../../store/useWaypointStore';
import { GentleCompassIcon } from './BotanicalIllustrations';

export const TopNav: React.FC = () => {
  const { roleView, setRoleView, simulatedNow, activeStudent, activeStaff, alerts, backfillOffers } =
    useWaypointStore();

  const unreadAlerts = alerts.filter((a) => !a.acknowledged).length;
  const pendingBackfills = backfillOffers.filter(
    (o) => o.status === 'pending' && o.offeredToStudentId === activeStudent.id
  ).length;

  const formattedTime = new Date(simulatedNow).toLocaleString('en-GB', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const staffLabel = activeStaff
    ? `${activeStaff.name}, ${DEPARTMENTS_META.find((d) => d.id === activeStaff.team)?.shortName ?? activeStaff.team}`
    : 'no staff selected';

  const context: Record<RoleView, string> = {
    student: `Viewing as ${activeStudent.name} (student)`,
    staff: `Viewing as ${staffLabel}`,
    split: `${activeStudent.name} and ${staffLabel}`,
    demo: 'Presenter controls',
  };

  const tabs: { id: RoleView; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'student',
      label: 'Student',
      icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
      badge: pendingBackfills > 0 ? pendingBackfills : undefined,
    },
    {
      id: 'staff',
      label: 'Staff',
      icon: <Users className="h-4 w-4" aria-hidden="true" />,
      badge: unreadAlerts > 0 ? unreadAlerts : undefined,
    },
    {
      id: 'split',
      label: 'Consent live',
      icon: <Columns2 className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: 'demo',
      label: 'Demo',
      icon: <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-forest-hover bg-forest text-cream shadow-card">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <GentleCompassIcon className="h-10 w-10 shrink-0" />
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-xl font-semibold tracking-tight text-cream">Waypoint</span>
              <span className="hidden rounded-full bg-butter px-2.5 py-0.5 text-xs font-semibold text-forest-deep sm:inline-block">
                One shared case. Tell it once.
              </span>
            </div>
            <p className="text-sm text-pistachio" aria-live="polite">
              {context[roleView]}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-eucalyptus/40 bg-forest-hover px-3.5 py-1.5 text-sm text-cream xl:flex"
            title="Simulated current time"
          >
            <Clock className="h-4 w-4 text-butter" aria-hidden="true" />
            <span>
              <span className="sr-only">Simulated time: </span>
              {formattedTime}
            </span>
          </div>

          <nav aria-label="Primary views" className="grid w-full grid-cols-2 gap-1 rounded-xl bg-forest-deep/70 p-1 sm:flex sm:w-auto">
            {tabs.map((tab) => {
              const active = roleView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleView(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition-colors focus-visible:outline-butter ${
                    active
                      ? 'bg-cream text-forest-deep shadow-card'
                      : 'text-cream hover:bg-forest-hover hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="ml-0.5 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-terracotta-cta px-1.5 text-xs font-bold text-white">
                      <span className="sr-only">{tab.badge} new</span>
                      <span aria-hidden="true">{tab.badge}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
