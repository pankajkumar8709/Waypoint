import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BellRing,
  Calendar,
  Check,
  FileText,
  Inbox,
  Phone,
  Search,
  Users,
} from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { StaffSubTab, SafetyContactOutcome, useWaypointStore } from '../../store/useWaypointStore';
import { StaffAlert, StudentCase, UrgencyTier } from '../../types/waypoint';
import { CaseRow } from './CaseRow';
import { NoticePanel, isOnCase } from './caseShared';
import { ImpactPanel } from './ImpactPanel';
import { ReferralInbox } from './ReferralInbox';
import { RoleSwitcher, teamShortName } from './RoleSwitcher';
import { SharedCaseDetail } from './SharedCaseDetail';
import { StaffCalendarView } from './StaffCalendarView';
import { TriageRuleViewer } from './TriageRuleViewer';

const URGENCY_WEIGHT: Record<UrgencyTier, number> = {
  safety: 4,
  severe: 3,
  moderate: 2,
  mild: 1,
};

const OUTCOMES: { value: SafetyContactOutcome; label: string }[] = [
  { value: 'reached', label: 'Reached the student' },
  { value: 'left_message', label: 'Left a message' },
  { value: 'unable_to_reach', label: 'Unable to reach' },
];

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';

const AlertItem: React.FC<{ alert: StaffAlert }> = ({ alert: al }) => {
  const { setSelectedStaffCaseId, setStaffSubTab, staffAcknowledgeAlert, staffRecordSafetyContact, cases, activeStaff } =
    useWaypointStore();
  // Name and message only for the case's lead team and duty staff (counselling / health). Everyone else gets a neutral prompt.
  const alertCase = cases.find((x) => x.id === al.studentId);
  const leadTeam = alertCase?.involvements.find((i) => i.role === 'lead' && i.status !== 'declined')?.team;
  const canSeeDetail =
    !!activeStaff &&
    (activeStaff.team === 'counselling' || activeStaff.team === 'health' || activeStaff.team === leadTeam);
  const [recording, setRecording] = useState(false);
  const [outcome, setOutcome] = useState<SafetyContactOutcome>('reached');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ackError, setAckError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      setError('Add a short note about the contact.');
      return;
    }
    const res = staffRecordSafetyContact(al.id, outcome, note.trim());
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setError(null);
    setRecording(false);
    setNote('');
  };

  return (
    <li className="rounded-2xl border border-terracotta-border bg-white p-4 text-sm shadow-card">
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-ink" aria-hidden="true" />
          <div>
            {canSeeDetail ? (
              <>
                <span className="font-semibold text-forest-deep">{al.studentName}</span>
                <p className="mt-0.5 text-forest-muted">{al.message}</p>
              </>
            ) : (
              <span className="font-semibold text-forest-deep">A student needs a duty check</span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedStaffCaseId(al.studentId);
              setStaffSubTab('queue');
            }}
            className={`min-h-[44px] rounded-xl border border-eucalyptus-input bg-cream-linen px-4 text-xs font-semibold text-forest-deep hover:bg-cream ${focusRing}`}
          >
            Open case
          </button>
          <button
            type="button"
            aria-expanded={recording}
            onClick={() => setRecording((v) => !v)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-forest bg-white px-4 text-xs font-semibold text-forest hover:bg-eucalyptus-wash ${focusRing}`}
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            Record contact
          </button>
          <button
            type="button"
            onClick={() => {
              const res = staffAcknowledgeAlert(al.id);
              setAckError(res.ok ? null : res.message);
            }}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-forest px-4 text-xs font-semibold text-cream hover:bg-forest-hover ${focusRing}`}
          >
            <Check className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
            Acknowledge
          </button>
        </div>
      </div>

      {ackError && (
        <p role="alert" className="mt-2 text-sm font-semibold text-terracotta-ink">
          {ackError}
        </p>
      )}

      {recording && (
        <form onSubmit={submit} className="mt-3 grid gap-3 border-t border-cream-border pt-3 sm:grid-cols-[200px_1fr_auto] sm:items-end">
          <div>
            <label htmlFor={`outcome-${al.id}`} className="block text-xs font-semibold text-forest-deep">
              Outcome
            </label>
            <select
              id={`outcome-${al.id}`}
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as SafetyContactOutcome)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-eucalyptus-input bg-white px-2 text-sm text-forest-deep"
            >
              {OUTCOMES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`note-${al.id}`} className="block text-xs font-semibold text-forest-deep">
              Note (required)
            </label>
            <textarea
              id={`note-${al.id}`}
              rows={2}
              value={note}
              required
              aria-invalid={!!error}
              aria-describedby={error ? `note-err-${al.id}` : undefined}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-xl border border-eucalyptus-input bg-white p-2 text-sm text-forest-deep"
            />
          </div>
          <button
            type="submit"
            className={`min-h-[44px] rounded-xl bg-forest px-4 text-xs font-semibold text-cream hover:bg-forest-hover ${focusRing}`}
          >
            Save contact
          </button>
          {error && (
            <p id={`note-err-${al.id}`} role="alert" className="text-xs font-semibold text-terracotta-ink sm:col-span-3">
              {error}
            </p>
          )}
        </form>
      )}
    </li>
  );
};

export const StaffShell: React.FC = () => {
  const {
    staffSubTab,
    setStaffSubTab,
    cases,
    alerts,
    referrals,
    activeStaff,
    selectedStaffCaseId,
    setSelectedStaffCaseId,
    getViewForActiveStaff,
    activeStaffId,
  } = useWaypointStore();

  const [urgencyFilter, setUrgencyFilter] = useState<'all' | UrgencyTier>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'urgency' | 'wait'>('urgency');
  const [searchQuery, setSearchQuery] = useState('');
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const myTeam = activeStaff?.team;
  const pendingToMyTeam = referrals.filter((r) => r.status === 'pending' && r.toTeam === myTeam).length;

  const accessibleIds = useMemo(
    () => new Set(cases.filter((c) => isOnCase(getViewForActiveStaff(c.id))).map((c) => c.id)),
    [cases, getViewForActiveStaff],
  );

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtering = urgencyFilter !== 'all' || teamFilter !== 'all' || q !== '';
    return cases
      .filter((c) => {
        const onCase = accessibleIds.has(c.id);
        if (scope === 'mine' && myTeam && !onCase) return false;
        // Filters and search would reveal tier, team or name of cases this team is not on, so they only match cases it is on.
        if (filtering && !onCase) return false;
        if (urgencyFilter !== 'all' && c.urgency !== urgencyFilter) return false;
        if (teamFilter !== 'all' && c.assignedTeam !== teamFilter) return false;
        if (q && !c.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const aOn = accessibleIds.has(a.id);
        const bOn = accessibleIds.has(b.id);
        // Cases the team is not on sort last, in a fixed order, so the order never hints at their urgency.
        if (aOn !== bOn) return aOn ? -1 : 1;
        if (!aOn) return a.id.localeCompare(b.id);
        if (sortBy === 'urgency') {
          const uDiff = URGENCY_WEIGHT[b.urgency] - URGENCY_WEIGHT[a.urgency];
          if (uDiff !== 0) return uDiff;
        }
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [cases, accessibleIds, scope, myTeam, urgencyFilter, teamFilter, searchQuery, sortBy]);

  // Closed cases the viewer's team is on get their own section and stay out of the open count. Cases it is not on are never marked closed.
  const isClosed = (c: StudentCase) => accessibleIds.has(c.id) && (!!c.closure || c.status === 'resolved');
  const openCases = filteredCases.filter((c) => !isClosed(c));
  const closedCases = filteredCases.filter(isClosed);

  // After a role switch, never leave a case selected that the new team is not on (no emergency grant either):
  // move to the first case it can open, or leave it to the neutral "not on this case" state.
  const lastStaffRef = useRef(activeStaffId);
  useEffect(() => {
    if (lastStaffRef.current === activeStaffId) return;
    lastStaffRef.current = activeStaffId;
    if (accessibleIds.has(selectedStaffCaseId)) return;
    const next = cases
      .filter((c) => accessibleIds.has(c.id))
      .sort((a, b) => URGENCY_WEIGHT[b.urgency] - URGENCY_WEIGHT[a.urgency] || a.createdAt.localeCompare(b.createdAt))[0];
    if (next) setSelectedStaffCaseId(next.id);
  }, [activeStaffId, accessibleIds, selectedStaffCaseId, cases, setSelectedStaffCaseId]);
  const navItems: { id: StaffSubTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'queue', label: 'Queue', icon: <Users className="h-4 w-4" aria-hidden="true" /> },
    { id: 'inbox', label: 'Referrals', icon: <Inbox className="h-4 w-4" aria-hidden="true" />, badge: pendingToMyTeam },
    { id: 'calendar', label: 'Calendars', icon: <Calendar className="h-4 w-4" aria-hidden="true" /> },
    { id: 'insights', label: 'Insights', icon: <BarChart3 className="h-4 w-4" aria-hidden="true" /> },
    { id: 'rules', label: 'How We Decide', icon: <FileText className="h-4 w-4" aria-hidden="true" /> },
  ];

  const onTabKey = (e: React.KeyboardEvent, idx: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % navItems.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + navItems.length) % navItems.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = navItems.length - 1;
    if (next < 0) return;
    e.preventDefault();
    const id = navItems[next].id;
    setStaffSubTab(id);
    tabRefs.current[id]?.focus();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="sr-only">Staff workspace</h1>
      {/* Workspace header strip */}
      <header className="mb-5 rounded-3xl border border-cream-border bg-cream-linen p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <RoleSwitcher />
            <p className="mt-2 text-sm text-forest-muted">
              Switch role to see how each team&apos;s view changes with the student&apos;s consent.
            </p>
          </div>
          <div
            className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              activeAlerts.length > 0
                ? 'border-terracotta-border bg-terracotta-wash text-terracotta-ink'
                : 'border-pistachio bg-pistachio-wash text-pistachio-ink'
            }`}
          >
            <BellRing className="h-4 w-4" aria-hidden="true" />
            {activeAlerts.length > 0
              ? `${activeAlerts.length} duty ${activeAlerts.length === 1 ? 'alert needs' : 'alerts need'} attention`
              : 'No duty alerts right now'}
          </div>
        </div>
      </header>

      {/* Sub-tabs */}
      <div
        role="tablist"
        aria-label="Staff workspace sections"
        className="mb-5 flex flex-wrap gap-1.5 rounded-2xl border border-cream-border bg-cream-linen p-1.5 shadow-card"
      >
        {navItems.map((item, idx) => {
          const active = staffSubTab === item.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              id={`staff-tab-${item.id}`}
              role="tab"
              type="button"
              aria-selected={active}
              aria-controls="staff-tabpanel"
              tabIndex={active ? 0 : -1}
              onClick={() => setStaffSubTab(item.id)}
              onKeyDown={(e) => onTabKey(e, idx)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition motion-reduce:transition-none ${focusRing} ${
                active ? 'bg-forest text-cream shadow-card' : 'text-forest hover:bg-cream'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-0.5 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                    active ? 'bg-butter text-butter-ink' : 'bg-terracotta-cta text-white'
                  }`}
                >
                  {item.badge}
                  <span className="sr-only"> pending for your team</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* The live region only announces a short status; the panel with its forms stays outside it. */}
      <p role="status" aria-live="polite" className="sr-only">
        {activeAlerts.length > 0
          ? `${activeAlerts.length} duty ${activeAlerts.length === 1 ? 'alert needs' : 'alerts need'} action`
          : ''}
      </p>
      <div>
        {activeAlerts.length > 0 && (
          <section
            aria-labelledby="duty-alerts-heading"
            className="mb-5 rounded-3xl border border-terracotta-border bg-terracotta-wash p-4 shadow-card sm:p-5"
          >
            <h2
              id="duty-alerts-heading"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-terracotta-ink"
            >
              <BellRing className="h-4 w-4" aria-hidden="true" />
              Duty alerts ({activeAlerts.length} needing attention)
            </h2>
            <ul className="mt-3 space-y-2.5">
              {activeAlerts.map((al) => (
                <AlertItem key={al.id} alert={al} />
              ))}
            </ul>
          </section>
        )}
      </div>

      <div id="staff-tabpanel" role="tabpanel" aria-labelledby={`staff-tab-${staffSubTab}`} tabIndex={-1}>
        {staffSubTab === 'queue' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="space-y-4 lg:col-span-5 xl:col-span-4" aria-labelledby="queue-heading">
              <div className="rounded-3xl border border-cream-border bg-cream-linen p-4 shadow-card sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="queue-heading" className="font-serif text-xl font-semibold text-forest-deep">
                    Cases ({openCases.length})
                  </h2>
                  <div
                    role="group"
                    aria-label="Case scope"
                    className="inline-flex rounded-xl border border-eucalyptus-input bg-white p-0.5"
                  >
                    {(
                      [
                        ['mine', `${myTeam ? teamShortName(myTeam) : 'My team'}'s cases`],
                        ['all', 'All cases'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={scope === id}
                        onClick={() => setScope(id)}
                        className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold ${focusRing} ${
                          scope === id ? 'bg-forest text-cream' : 'text-forest hover:bg-cream'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-forest-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      aria-label="Filter queue by student name"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search student..."
                      className="min-h-[44px] w-full rounded-xl border border-eucalyptus-input bg-white py-2 pl-9 pr-3 text-sm text-forest-deep placeholder:text-forest-subtle"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                    <select
                      aria-label="Filter by urgency"
                      value={urgencyFilter}
                      onChange={(e) => setUrgencyFilter(e.target.value as 'all' | UrgencyTier)}
                      className="min-h-[44px] rounded-xl border border-eucalyptus-input bg-white px-2 text-xs text-forest-deep"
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
                      className="min-h-[44px] rounded-xl border border-eucalyptus-input bg-white px-2 text-xs text-forest-deep"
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
                      className="min-h-[44px] rounded-xl border border-eucalyptus-input bg-white px-2 text-xs text-forest-deep"
                    >
                      <option value="urgency">Sort: Urgency</option>
                      <option value="wait">Sort: Wait time</option>
                    </select>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {openCases.length === 0 && closedCases.length === 0 ? (
                    <NoticePanel
                      Icon={Users}
                      headingLevel="h3"
                      title={scope === 'mine' ? 'No cases for your team here' : 'No cases match'}
                      className="!py-8"
                      action={
                        scope === 'mine' ? (
                          <button
                            type="button"
                            onClick={() => setScope('all')}
                            className={`min-h-[44px] rounded-xl border border-eucalyptus-input bg-white px-4 text-sm font-semibold text-forest-deep hover:bg-eucalyptus-wash ${focusRing}`}
                          >
                            Show all cases
                          </button>
                        ) : undefined
                      }
                    >
                      {scope === 'mine'
                        ? 'No cases involve your team with these filters.'
                        : 'Try clearing the search or the filters.'}
                    </NoticePanel>                  ) : (
                    openCases.map((c) => (
                      <CaseRow
                        key={c.id}
                        studentCase={c}
                        selected={c.id === selectedStaffCaseId}
                        onSelect={setSelectedStaffCaseId}
                      />
                    ))
                  )}
                </div>
                {closedCases.length > 0 && (
                  <div className="mt-5">
                    <h3 className="font-serif text-lg font-semibold text-forest-deep">Closed ({closedCases.length})</h3>
                    <div className="mt-2 space-y-2.5">
                      {closedCases.map((c) => (
                        <CaseRow key={c.id} studentCase={c} selected={c.id === selectedStaffCaseId} onSelect={setSelectedStaffCaseId} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="lg:col-span-7 xl:col-span-8" aria-label="Selected shared case details">
              <SharedCaseDetail />
            </section>
          </div>
        )}

        {staffSubTab === 'inbox' && <ReferralInbox />}
        {staffSubTab === 'calendar' && <StaffCalendarView />}
        {staffSubTab === 'insights' && <ImpactPanel />}
        {staffSubTab === 'rules' && <TriageRuleViewer />}
      </div>
    </div>
  );
};
