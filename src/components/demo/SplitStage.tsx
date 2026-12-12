import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Eye, Smartphone, Users } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { ALL_PASSPORT_FIELDS, getStaffCaseView } from '../../engine/careTeam';
import { useWaypointStore } from '../../store/useWaypointStore';
import { SharedCaseDetail } from '../staff/SharedCaseDetail';
import { FIELD_META, firstNameOf, joinList } from '../student/studentFormat';
import { TellItOncePassport } from '../student/TellItOncePassport';

const MAYA_ID = 'stu-maya';
const QUICK_STAFF = ['staff-claire', 'staff-priya', 'staff-daniel', 'staff-hannah'];
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';

const teamShort = (id: string) => DEPARTMENTS_META.find((d) => d.id === id)?.shortName ?? id;
const teamLong = (id: string) => DEPARTMENTS_META.find((d) => d.id === id)?.name ?? id;

type MobileTab = 'student' | 'staff';

export const SplitStage: React.FC = () => {
  const {
    activeStudentId,
    setActiveStudentId,
    setSelectedStaffCaseId,
    staffUsers,
    activeStaffId,
    activeStaff,
    cases,
    simulatedNow,
    setActiveStaffId,
  } = useWaypointStore();

  const maya = cases.find((c) => c.id === MAYA_ID);

  // Enter the stage on Maya's case, on both sides.
  useEffect(() => {
    if (activeStudentId !== MAYA_ID) setActiveStudentId(MAYA_ID);
    setSelectedStaffCaseId(MAYA_ID);
    // Run on mount only; the stage always starts on Maya.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [tab, setTab] = useState<MobileTab>('student');
  const passportRef = useRef<HTMLDivElement>(null);
  const staffRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);

  // The sticky bar sits under the sticky top nav, whose height changes with the viewport.
  const [navH, setNavH] = useState(64);
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('header.sticky');
    if (!nav) return;
    const measure = () => setNavH(Math.round(nav.getBoundingClientRect().height));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, []);

  // The key moment is the switches, so start the Passport column scrolled to them (the summary is one scroll up).
  useEffect(() => {
    const box = passportRef.current;
    const target = box?.querySelector<HTMLElement>('#controls-heading');
    if (box && target && window.matchMedia('(min-width: 1024px)').matches) {
      box.scrollTop = target.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8;
    }
  }, [activeStudentId]);

  // A different staff member starts at the top of the case, where the consent banner and fields are.
  useEffect(() => {
    if (staffRef.current) staffRef.current.scrollTop = 0;
  }, [activeStaffId]);

  /* ---------- live effect: what the selected staff member can read, asked of the engine ---------- */
  const view = useMemo(
    () => (maya && activeStaff ? getStaffCaseView(maya, activeStaff, simulatedNow) : null),
    [maya, activeStaff, simulatedNow]
  );
  const open = ALL_PASSPORT_FIELDS.filter((f) => view?.fieldAccess[f]);
  const count = open.length;
  const total = ALL_PASSPORT_FIELDS.length;
  const openLabels = open.map((f) => FIELD_META.find((m) => m.id === f)?.label ?? f);
  const who = activeStaff ? `${firstNameOf(activeStaff.name)} (${teamLong(activeStaff.team)})` : 'No staff member';
  const emergency = !!view?.emergencyAccessActive;
  const effectText = !activeStaff
    ? 'Choose a staff member to see what they can read.'
    : count === 0
      ? `${who} can see none of the ${total} fields`
      : count === total
        ? `${who} can see all ${total} fields: ${joinList(openLabels)}`
        : `${who} can see ${count} of ${total} fields: ${joinList(openLabels)}`;

  const [delta, setDelta] = useState<{ from: number; to: number } | null>(null);
  const [flash, setFlash] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const prev = useRef<{ staff: string | undefined; sig: string; count: number } | null>(null);
  const deltaTimer = useRef<number | undefined>(undefined);
  const sig = open.join(',');
  const amount = count === total ? `all ${total}` : count === 0 ? `none of the ${total}` : `${count} of ${total}`;

  useEffect(() => {
    const last = prev.current;
    prev.current = { staff: activeStaffId, sig, count };
    if (!last) return;
    if (last.staff !== activeStaffId) {
      window.clearTimeout(deltaTimer.current);
      setDelta(null);
      setAnnouncement(`Viewing as ${activeStaff ? `${firstNameOf(activeStaff.name)}, ${teamLong(activeStaff.team)}` : "nobody"}: ${amount} fields`);
      return;
    }
    if (last.sig === sig) return;
    setFlash((n) => n + 1);
    setAnnouncement(`${who} can now see ${amount} fields`);
    if (last.count !== count) {
      setDelta({ from: last.count, to: count });
      window.clearTimeout(deltaTimer.current);
      deltaTimer.current = window.setTimeout(() => setDelta(null), 8000);
    }
    // effectText derives from the same inputs as sig, count and activeStaffId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStaffId, sig, count]);
  useEffect(() => () => window.clearTimeout(deltaTimer.current), []);

  const quick = QUICK_STAFF.map((id) => staffUsers.find((u) => u.id === id)).filter(
    (u): u is NonNullable<typeof u> => Boolean(u)
  );

  const staffButtons = (compact: boolean) => (
    <div role="group" aria-label="View as team member" className="grid grid-cols-4 gap-1.5 lg:flex lg:flex-wrap">
      {quick.map((u) => {
        const on = u.id === activeStaffId;
        return (
          <button
            key={u.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              setActiveStaffId(u.id);
              setSelectedStaffCaseId(MAYA_ID);
            }}
            className={`min-h-[44px] rounded-xl border px-2 text-sm font-semibold lg:px-3.5 ${FOCUS} ${
              on
                ? 'border-forest bg-forest text-cream'
                : 'border-eucalyptus-input bg-white text-forest-deep hover:bg-cream'
            }`}
          >
            {firstNameOf(u.name)}
            <span className={`block text-xs font-normal leading-tight ${on ? 'text-pistachio' : 'text-forest-muted'}`}>
              {compact ? teamShort(u.team).split(' ')[0] : teamShort(u.team)}
            </span>
          </button>
        );
      })}
    </div>
  );

  // Page chrome above the columns: nav, caption, sticky effect bar (desktop also keeps the bar sticky).
  const stageHeight = 'lg:h-[max(20rem,calc(100dvh-var(--wp-nav-h)-10.5rem-var(--wp-dock-h,3.75rem)))]';

  const tabBtn = (id: MobileTab, label: string, Icon: typeof Smartphone) => (
    <button
      type="button"
      role="tab"
      id={`split-tab-${id}`}
      aria-selected={tab === id}
      aria-controls={`split-panel-${id}`}
      tabIndex={tab === id ? 0 : -1}
      onClick={() => setTab(id)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next: MobileTab = id === 'student' ? 'staff' : 'student';
          setTab(next);
          document.getElementById(`split-tab-${next}`)?.focus();
        }
      }}
      className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold ${FOCUS} ${
        tab === id ? 'bg-forest text-cream' : 'text-forest-deep hover:bg-cream-linen'
      }`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );

  return (
    <div
      className="mx-auto max-w-[1600px] px-3 py-3 sm:px-5 sm:py-4"
      style={{ ['--wp-nav-h' as string]: `${navH}px` }}
    >
      <h1 className="sr-only">Consent in action</h1>
      <p className="mb-2 px-1 text-sm font-medium text-forest-deep">
        Change what Maya shares on the student side. The staff side updates straight away.
        {activeStudentId !== MAYA_ID && (
          <span role="status" className="ml-2 text-terracotta-ink">
            Switching to Maya&rsquo;s case.
          </span>
        )}
      </p>

      <div
        ref={chromeRef}
        className="sticky z-20 -mx-3 bg-cream/95 px-3 pb-2 pt-1 backdrop-blur sm:-mx-5 sm:px-5"
        style={{ top: 'var(--wp-nav-h)' }}
      >
        <div
          key={flash}
          className={`rounded-2xl border-2 border-forest bg-white px-3.5 py-2.5 shadow-card ${flash > 0 ? 'wp-effect-flash' : ''}`}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex min-w-0 flex-1 basis-[22rem] flex-wrap items-center gap-x-3 gap-y-1.5 lg:flex-nowrap">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-cream">
                <Eye className="h-3.5 w-3.5 text-butter" aria-hidden="true" />
                Live effect
              </span>
              <p className="order-last min-w-0 basis-full text-sm font-semibold leading-snug text-forest-deep lg:order-none lg:basis-auto">
                {effectText}
                {emergency && <span className="font-normal text-terracotta-ink"> (emergency access)</span>}
              </p>
              <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
                {ALL_PASSPORT_FIELDS.map((f) => (
                  <span
                    key={f}
                    title={FIELD_META.find((m) => m.id === f)?.label}
                    className={`h-3.5 w-3.5 rounded-full border-2 border-forest ${
                      view?.fieldAccess[f] ? 'bg-forest' : 'wp-hatch bg-white'
                    }`}
                  />
                ))}
              </span>
              {delta && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-butter px-2.5 py-1 text-xs font-bold tabular-nums text-butter-ink">
                  <span className="sr-only">Changed from </span>
                  {delta.from}
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  <span className="sr-only"> to </span>
                  {delta.to}
                </span>
              )}
            </div>
            <div className="hidden lg:block">{staffButtons(false)}</div>
          </div>
        </div>
        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>

        <div role="tablist" aria-label="Choose a side" className="mt-2 flex gap-1.5 rounded-2xl border border-cream-border bg-white p-1 lg:hidden">
          {tabBtn('student', 'Maya (student)', Smartphone)}
          {tabBtn('staff', 'Staff view', Users)}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section
          id="split-panel-student"
          aria-label="Student side"
          className={`min-h-0 min-w-0 flex-col ${stageHeight} ${tab === 'student' ? 'flex' : 'hidden'} lg:flex`}
        >
          <h2 id="split-student" className="mb-2 hidden shrink-0 items-center gap-2 font-serif text-lg font-semibold text-forest-deep lg:flex">
            <Smartphone className="h-5 w-5 text-eucalyptus-input" aria-hidden="true" />
            Maya (student side)
          </h2>
          <div
            ref={passportRef}
            role="region"
            aria-label="Maya, student side"
            tabIndex={0}
            className={`relative min-h-0 flex-1 rounded-[2rem] border-4 border-forest bg-cream p-3 shadow-editorial lg:overflow-y-auto ${FOCUS}`}
          >
            <TellItOncePassport />
          </div>
        </section>

        <section
          id="split-panel-staff"
          aria-label="Staff side"
          className={`min-h-0 min-w-0 flex-col ${stageHeight} ${tab === 'staff' ? 'flex' : 'hidden'} lg:flex`}
        >
          <h2 id="split-staff" className="mb-2 hidden shrink-0 font-serif text-lg font-semibold text-forest-deep lg:block">
            Staff workspace (staff side)
          </h2>
          <div className="flex min-h-0 flex-1 flex-col rounded-3xl border border-cream-border bg-white shadow-editorial">
            <div className="shrink-0 rounded-t-3xl border-b border-cream-border bg-cream-linen px-4 py-3 lg:hidden">
              <p className="mb-2 text-sm text-forest-muted">
                Viewing Maya&rsquo;s case as{' '}
                <strong className="text-forest-deep">
                  {activeStaff ? `${firstNameOf(activeStaff.name)}, ${teamShort(activeStaff.team)}` : 'no staff selected'}
                </strong>
              </p>
              {staffButtons(true)}
            </div>
            {/* Own scroll container, so the staff case's sticky header is contained and cannot cover the strip above. */}
            <div
              ref={staffRef}
              role="region"
              aria-label="Staff case view"
              tabIndex={0}
              className={`relative min-h-0 flex-1 p-3 sm:p-4 lg:overflow-y-auto ${FOCUS}`}
            >
              <SharedCaseDetail />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SplitStage;
