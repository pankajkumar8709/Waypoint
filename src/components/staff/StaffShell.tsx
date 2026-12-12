import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Calendar,
  Check,
  FileText,
  Filter,
  Search,
  Users,
} from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { StaffSubTab, useWaypointStore } from '../../store/useWaypointStore';
import { UrgencyTier } from '../../types/waypoint';
import { UrgencyBadge } from '../common/UrgencyBadge';
import { SharedCaseDetail } from './SharedCaseDetail';
import { StaffCalendarView } from './StaffCalendarView';
import { TriageRuleViewer } from './TriageRuleViewer';

const URGENCY_WEIGHT: Record<UrgencyTier, number> = {
  safety: 4,
  severe: 3,
  moderate: 2,
  mild: 1,
};

export const StaffShell: React.FC = () => {
  const {
    staffSubTab,
    setStaffSubTab,
    cases,
    alerts,
    simulatedNow,
    selectedStaffCaseId,
    setSelectedStaffCaseId,
    staffAcknowledgeAlert,
  } = useWaypointStore();

  const [urgencyFilter, setUrgencyFilter] = useState<'all' | UrgencyTier>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'urgency' | 'wait'>('urgency');
  const [searchQuery, setSearchQuery] = useState('');

  const activeAlerts = alerts.filter((a) => !a.acknowledged);

  const formatWaitTime = (createdIso: string): string => {
    const diffMs = Math.max(0, new Date(simulatedNow).getTime() - new Date(createdIso).getTime());
    const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    if (days === 0 && hours === 0) return 'Just now';
    if (days === 0) return `${hours}h`;
    return `${days}d ${hours}h`;
  };

  const filteredCases = useMemo(() => {
    return cases
      .filter((c) => {
        if (urgencyFilter !== 'all' && c.urgency !== urgencyFilter) return false;
        if (teamFilter !== 'all' && c.assignedTeam !== teamFilter) return false;
        if (
          searchQuery.trim() &&
          !c.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'urgency') {
          const uDiff = URGENCY_WEIGHT[b.urgency] - URGENCY_WEIGHT[a.urgency];
          if (uDiff !== 0) return uDiff;
        }
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [cases, urgencyFilter, teamFilter, searchQuery, sortBy]);

  const navItems: { id: StaffSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'queue', label: 'Queue & Shared Cases', icon: <Users className="h-4 w-4" aria-hidden="true" /> },
    { id: 'calendar', label: 'Counsellor Calendars', icon: <Calendar className="h-4 w-4" aria-hidden="true" /> },
    { id: 'rules', label: 'Triage Rules ("How We Decide")', icon: <FileText className="h-4 w-4" aria-hidden="true" /> },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Staff Sub-Navigation */}
      <nav
        aria-label="Staff sections"
        className="mb-6 flex flex-wrap gap-1.5 rounded-2xl border border-cream-border bg-cream-linen p-1.5 shadow-card"
      >
        {navItems.map((item) => {
          const active = staffSubTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStaffSubTab(item.id)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-forest text-cream shadow-card'
                  : 'text-forest hover:bg-cream'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Live Alerts Panel */}
      {activeAlerts.length > 0 && (
        <section
          aria-label="Urgent staff alerts"
          className="mb-6 rounded-3xl border border-terracotta-border bg-terracotta-wash p-5 shadow-card"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-terracotta-ink">
            <BellRing className="h-4 w-4" aria-hidden="true" />
            Duty Alerts ({activeAlerts.length} needing attention)
          </div>
          <div className="mt-3 space-y-2.5">
            {activeAlerts.map((al) => (
              <div
                key={al.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-terracotta-border bg-white p-4 text-xs shadow-card sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-ink" aria-hidden="true" />
                  <div>
                    <span className="font-semibold text-forest-deep">{al.studentName}</span>
                    <p className="mt-0.5 text-forest-muted">{al.message}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStaffCaseId(al.studentId);
                      setStaffSubTab('queue');
                    }}
                    className="rounded-xl border border-eucalyptus-input bg-cream-linen px-3 py-1.5 font-semibold text-forest-deep hover:bg-cream"
                  >
                    Open case
                  </button>
                  <button
                    type="button"
                    onClick={() => staffAcknowledgeAlert(al.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-forest px-3 py-1.5 font-semibold text-cream hover:bg-forest-hover"
                  >
                    <Check className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
                    Acknowledge
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {staffSubTab === 'queue' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Queue */}
          <section className="space-y-4 lg:col-span-5" aria-label="Student triage queue">
            <div className="rounded-3xl border border-cream-border bg-cream-linen p-4 shadow-card sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-forest-deep">
                  Shared Case Queue ({filteredCases.length})
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-pistachio-wash px-2.5 py-0.5 text-xs font-semibold text-pistachio-ink">
                  <Filter className="h-3 w-3" aria-hidden="true" />
                  Live
                </span>
              </div>

              {/* Search & Filters */}
              <div className="mt-3 space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-forest-subtle" />
                  <input
                    type="search"
                    aria-label="Filter queue by student name"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search student..."
                    className="w-full rounded-xl border border-eucalyptus-input bg-white py-2 pl-8 pr-3 text-xs text-forest-deep placeholder:text-forest-subtle"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="Filter by urgency"
                    value={urgencyFilter}
                    onChange={(e) => setUrgencyFilter(e.target.value as 'all' | UrgencyTier)}
                    className="rounded-xl border border-eucalyptus-input bg-white px-2 py-1.5 text-xs text-forest-deep"
                  >
                    <option value="all">All tiers</option>
                    <option value="safety">Safety Follow-Up</option>
                    <option value="severe">Priority</option>
                    <option value="moderate">Moderate</option>
                    <option value="mild">Mild</option>
                  </select>
                  <select
                    aria-label="Filter by team"
                    value={teamFilter}
                    onChange={(e) => setTeamFilter(e.target.value)}
                    className="rounded-xl border border-eucalyptus-input bg-white px-2 py-1.5 text-xs text-forest-deep"
                  >
                    <option value="all">All teams</option>
                    {DEPARTMENTS_META.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.shortName}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort queue"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'urgency' | 'wait')}
                    className="rounded-xl border border-eucalyptus-input bg-white px-2 py-1.5 text-xs text-forest-deep"
                  >
                    <option value="urgency">Sort: Urgency</option>
                    <option value="wait">Sort: Wait time</option>
                  </select>
                </div>
              </div>

              {/* Queue Rows */}
              <div className="mt-4 space-y-2.5">
                {filteredCases.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-cream-border bg-white p-6 text-center text-xs text-forest-muted">
                    No cases match your filters.
                  </div>
                ) : (
                  filteredCases.map((c) => {
                    const selected = c.id === selectedStaffCaseId;
                    const teamName =
                      DEPARTMENTS_META.find((d) => d.id === c.assignedTeam)?.shortName ??
                      c.assignedTeam;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedStaffCaseId(c.id)}
                        className={`w-full rounded-2xl border p-3.5 text-left transition ${
                          selected
                            ? 'border-forest bg-white shadow-card ring-1 ring-forest'
                            : 'border-cream-border bg-cream/70 hover:border-eucalyptus-input hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-forest-deep">{c.name}</span>
                          <UrgencyBadge urgency={c.urgency} context="staff" />
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-xs text-forest-muted">
                          <span>Team: {teamName}</span>
                          <span className="tabular-nums">Waited: {formatWaitTime(c.createdAt)}</span>
                        </div>
                        <div className="mt-1 text-[11px] text-forest-subtle">
                          {c.booking
                            ? `Booked: ${c.booking.slotLabel}`
                            : c.suggestedSlot
                              ? `Suggested: ${c.suggestedSlot.slotLabel}`
                              : c.status.replace(/_/g, ' ')}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* Right Column: Shared Case Detail */}
          <section className="lg:col-span-7" aria-label="Selected shared case details">
            <SharedCaseDetail />
          </section>
        </div>
      )}

      {staffSubTab === 'calendar' && <StaffCalendarView />}
      {staffSubTab === 'rules' && <TriageRuleViewer />}
    </div>
  );
};
