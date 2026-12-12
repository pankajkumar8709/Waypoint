import React, { useEffect, useRef, useState } from 'react';
import { FolderOpen, Lock, ShieldAlert, UserCog } from 'lucide-react';
import { useWaypointStore } from '../../store/useWaypointStore';
import { ActionStatus, BTN_QUIET, BTN_SECONDARY, NoticePanel, isOnCase, useActionStatus } from './caseShared';
import { CaseActions, EmergencyDialog } from './CaseActions';
import { CaseHeader } from './CaseHeader';
import { CaseTimeline } from './CaseTimeline';
import { CareTeamPanel } from './CareTeamPanel';
import { ConsentLens } from './ConsentLens';
import { ReferralDialog } from './ReferralDialog';
import { TaskPanel } from './TaskPanel';

/** Width of the element itself (not the viewport), so the layout also works in a narrow split-screen column. */
function useWide(ref: React.RefObject<HTMLElement>, threshold: number): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWide(el.getBoundingClientRect().width >= threshold);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, threshold]);
  return wide;
}

/** True when the viewport is at least px tall, so a sticky header never eats a short screen. */
function useMinHeight(px: number): boolean {
  const query = `(min-height: ${px}px)`;
  const [ok, setOk] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    const on = () => setOk(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return ok;
}

const URGENCY_RANK: Record<string, number> = { safety: 4, severe: 3, moderate: 2, mild: 1 };

const CaseWorkspace: React.FC<{ wide: boolean }> = ({ wide }) => {
  const tall = useMinHeight(800);
  const store = useWaypointStore();
  const {
    cases,
    selectedStaffCaseId,
    activeStaff,
    getViewForActiveStaff,
    overlapFlagsByCase,
    referrals,
    tasks,
    simulatedNow,
  } = store;

  const [referOpen, setReferOpen] = useState(false);
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const [status, report] = useActionStatus();

  const c = cases.find((x) => x.id === selectedStaffCaseId);
  const caseId = c?.id;
  const staffId = activeStaff?.id;

  // Close dialogs when the user switches case or staff member.
  useEffect(() => {
    setReferOpen(false);
    setEmergencyOpen(false);
  }, [caseId, staffId]);

  const accessibleCases = cases.filter((x) => isOnCase(getViewForActiveStaff(x.id)));
  const firstAccessible = accessibleCases
    .slice()
    .sort((a, b) => (URGENCY_RANK[b.urgency] ?? 0) - (URGENCY_RANK[a.urgency] ?? 0))[0];
  const openFirst = firstAccessible ? (
    <button
      type="button"
      onClick={() => store.setSelectedStaffCaseId(firstAccessible.id)}
      className={BTN_SECONDARY}
    >
      Open the first case for your team
    </button>
  ) : undefined;

  if (!c) {
    return (
      <NoticePanel Icon={FolderOpen} title="Pick a case" action={openFirst}>
        Each student has one shared case. You will see what they have chosen to share with your team, and nothing more.
      </NoticePanel>
    );
  }

  const view = getViewForActiveStaff(c.id);
  if (!activeStaff || !view) {
    return (
      <NoticePanel Icon={UserCog} title="Choose who you are acting as">
        What you can see depends on your team, so pick a staff member first.
      </NoticePanel>
    );
  }

  // Not on this case and no emergency grant: no name, no tier, nothing about the student.
  if (!isOnCase(view)) {
    return (
      <>
        <NoticePanel Icon={Lock} title="Your team is not on this case" action={openFirst}>
          A team joins when someone refers the student to it with the student&apos;s agreement.
        </NoticePanel>
        <div className="mt-3 text-center">
          <button type="button" onClick={() => setEmergencyOpen(true)} className={BTN_QUIET}>
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Request emergency access
          </button>
        </div>
        <ActionStatus status={status} className="mt-2" />
        <EmergencyDialog
          anonymous
          open={emergencyOpen}
          onClose={() => setEmergencyOpen(false)}
          c={c}
          staff={activeStaff}
          onDone={report}
          fallbackFocusId="staff-tabpanel"
        />
      </>
    );
  }
  const staff = activeStaff;
  const myInvolvement = c.involvements.find((i) => i.team === staff.team);
  const canWrite = (!!myInvolvement && myInvolvement.status === 'active') || view.emergencyAccessActive;
  const writeBlockedReason =
    view.involvedAs === 'invited'
      ? `${staff.name}'s team has been invited. Accept the referral in the Care team panel to start adding to the timeline.`
      : `${staff.name}'s team (${staff.title}) is not actively involved in this case, so notes and contact logs are switched off. A referral, or emergency access, would open them.`;

  const caseReferrals = referrals.filter((r) => r.caseId === c.id);
  const retellsAvoided = caseReferrals.filter((r) => r.status === 'accepted' && r.handoverNote.trim().length > 0).length;
  const flags = overlapFlagsByCase[c.id] ?? [];
  const canRefer = canWrite && c.status !== 'resolved';

  const lens = (
    <ConsentLens
      key={`lens-${c.id}-${staff.id}`}
      c={c}
      view={view}
      staff={staff}
      simulatedNow={simulatedNow}
      onRequestEmergency={() => setEmergencyOpen(true)}
      onRecordView={() => store.staffRecordPassportView(c.id)}
    />
  );
  const timeline = (
    <CaseTimeline
      key={`tl-${c.id}-${staff.id}`}
      c={c}
      view={view}
      staff={staff}
      referrals={caseReferrals}
      simulatedNow={simulatedNow}
      canWrite={canWrite}
      writeBlockedReason={writeBlockedReason}
      addTimelineNote={store.addTimelineNote}
      logOutreach={store.logOutreach}
    />
  );
  const team = (
    <CareTeamPanel
      key={`team-${c.id}-${staff.id}`}
      c={c}
      view={view}
      staff={staff}
      referrals={caseReferrals}
      flags={flags}
      simulatedNow={simulatedNow}
      canRefer={canRefer}
      onRefer={() => setReferOpen(true)}
      transferLead={store.transferLead}
      respondToReferral={store.respondToReferral}
      setInvolvementNextAction={store.setInvolvementNextAction}
    />
  );
  const taskPanel = (
    <TaskPanel
      key={`tasks-${c.id}-${staff.id}`}
      c={c}
      view={view}
      staff={staff}
      tasks={tasks}
      simulatedNow={simulatedNow}
      canWrite={canWrite}
      addTask={store.addTask}
      completeTask={store.completeTask}
    />
  );
  const actions = (
    <CaseActions
      key={`act-${c.id}-${staff.id}`}
      c={c}
      view={view}
      staff={staff}
      canWrite={canWrite}
      emergencyOpen={emergencyOpen}
      onEmergencyOpenChange={setEmergencyOpen}
    />
  );

  return (
    <div className="space-y-4">
      <div className={wide && tall ? 'sticky top-20 z-20' : undefined}>
        <CaseHeader c={c} view={view} retellsAvoided={retellsAvoided} onConfirmSevere={() => report(store.staffConfirmSevereBooking(c.id, staff.name))} />
      </div>

      <ActionStatus status={status} />

      {wide ? (
        <div className="grid items-start gap-4" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' }}>
          <div className="space-y-4">{timeline}</div>
          <div className="space-y-4">
            {lens}
            {team}
            {taskPanel}
            {actions}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {lens}
          {timeline}
          {team}
          {taskPanel}
          {actions}
        </div>
      )}

      <ReferralDialog
        open={referOpen}
        onClose={() => setReferOpen(false)}
        c={c}
        staff={staff}
        referrals={caseReferrals}
        createReferral={store.createReferral}
        onSent={report}
      />
    </div>
  );
};

export const SharedCaseDetail: React.FC = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const wide = useWide(rootRef, 860);
  return (
    <div ref={rootRef} data-testid="shared-case-detail">
      <CaseWorkspace wide={wide} />
    </div>
  );
};