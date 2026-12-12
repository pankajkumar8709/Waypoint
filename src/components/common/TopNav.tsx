import React from 'react';
import { Clock, SlidersHorizontal, UserCheck, Users } from 'lucide-react';
import { RoleView, useWaypointStore } from '../../store/useWaypointStore';
import { GentleCompassIcon } from './BotanicalIllustrations';

export const TopNav: React.FC = () => {
  const { roleView, setRoleView, simulatedNow, activeStudent, alerts, backfillOffers } =
    useWaypointStore();

  const unreadAlerts = alerts.filter((a) => !a.acknowledged).length;
  const pendingBackfills = backfillOffers.filter(
    (o) => o.status === 'pending' && o.offeredToStudentId === activeStudent.id
  ).length;

  const formattedTime = new Date(simulatedNow).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const tabs: { id: RoleView; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'student',
      label: 'Student view',
      icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
      badge: pendingBackfills > 0 ? pendingBackfills : undefined,
    },
    {
      id: 'staff',
      label: 'Staff view',
      icon: <Users className="h-4 w-4" aria-hidden="true" />,
      badge: unreadAlerts > 0 ? unreadAlerts : undefined,
    },
    {
      id: 'demo',
      label: 'Demo controls',
      icon: <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-forest-hover bg-forest text-cream shadow-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <GentleCompassIcon className="h-10 w-10 shrink-0" />
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-serif text-xl font-semibold tracking-tight text-cream">
                  Waypoint
                </span>
                <span className="hidden rounded-full bg-butter px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-forest-deep sm:inline-block">
                  Never Wait Alone
                </span>
              </div>
              <p className="text-xs text-pistachio">
                {activeStudent.name} · Joined-Up Student Wellbeing
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-full border border-eucalyptus/40 bg-forest-hover px-3 py-1 text-xs text-cream sm:hidden"
            title="Simulated current time"
          >
            <Clock className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
            <span>{formattedTime}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-eucalyptus/40 bg-forest-hover px-3.5 py-1.5 text-xs text-cream sm:flex"
            title="Simulated current time"
          >
            <Clock className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
            <span>{formattedTime}</span>
          </div>

          <nav
            aria-label="Role switcher"
            className="flex w-full rounded-xl bg-forest-deep/70 p-1 sm:w-auto"
          >
            {tabs.map((tab) => {
              const active = roleView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleView(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all focus-visible:outline-butter sm:flex-initial sm:px-3.5 sm:text-sm ${
                    active
                      ? 'bg-cream text-forest-deep shadow-card'
                      : 'text-cream/90 hover:bg-forest-hover hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className="ml-0.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-terracotta-cta px-1.5 text-[10px] font-bold text-white">
                      {tab.badge}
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
