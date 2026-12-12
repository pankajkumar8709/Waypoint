import React, { useEffect, useRef, useState } from 'react';
import { ListChecks, X } from 'lucide-react';
import { useWaypointStore } from '../../store/useWaypointStore';

const MAYA_ID = 'stu-maya';

interface Step {
  title: string;
  say: string;
  go: (api: Nav) => void;
}

interface Nav {
  go: (opts: { role: 'student' | 'staff' | 'split' | 'demo'; student?: string; staff?: string; caseId?: string }) => void;
  studentTab: ReturnType<typeof useWaypointStore>['setStudentSubTab'];
  staffTab: ReturnType<typeof useWaypointStore>['setStaffSubTab'];
}

// The wording of `say` is mirrored in README.md and docs/03-pitch-script.md. Keep them in step.
const STEPS: Step[] = [
  {
    title: "Maya's story is already told",
    say: "Student → Your care team. Maya's seeded check-in is already done. Show her single summary and the teams helping.",
    go: ({ go, studentTab }) => {
      go({ role: 'student', student: MAYA_ID });
      studentTab('careteam');
    },
  },
  {
    title: 'Claire (Senior Counsellor) opens Maya: one shared timeline',
    say: 'Staff → Queue → Maya. One case and one timeline across teams. The lead team is named.',
    go: ({ go, staffTab }) => {
      go({ role: 'staff', staff: 'staff-claire', caseId: MAYA_ID });
      staffTab('queue');
    },
  },
  {
    title: 'Priya (Academic Adviser) sees the same case through consent',
    say: 'Same case, different view. Fields Maya has not shared with Academic Advising are locked.',
    go: ({ go, staffTab }) => {
      go({ role: 'staff', staff: 'staff-priya', caseId: MAYA_ID });
      staffTab('queue');
    },
  },
  {
    title: 'Claire refers Maya to Financial Aid, first with sharing off',
    say: "Go to Consent live. In the student column, expand 'Other teams' and leave Financial Aid OFF. As Claire, open 'Refer to another team'. Choose Financial Aid, type a short reason (it is required) and press Send. Read the kind 'Let's pause here' block, then press Cancel. Switch Financial Aid ON in the student column. Open 'Refer to another team' again, choose Financial Aid, type the reason again and press Send. On a phone, switch between the 'Maya (student)' and 'Staff view' tabs.",
    go: ({ go }) => go({ role: 'split', student: MAYA_ID, staff: 'staff-claire', caseId: MAYA_ID }),
  },
  {
    title: 'Daniel (Accessibility Adviser) accepts the pending handover',
    say: 'Staff → Referrals. Daniel accepts the pending handover to Accessibility. It was seeded earlier, not the one you just sent. Maya does not repeat her story.',
    go: ({ go, staffTab }) => {
      go({ role: 'staff', staff: 'staff-daniel', caseId: MAYA_ID });
      staffTab('inbox');
    },
  },
  {
    title: 'Claire sees the overlap flag and lets Academic Advising lead',
    say: "Staff → Queue → Maya. Scroll to the 'Care team' panel inside the case. Read the overlap flag: two teams were about to contact her about one deadline. Click 'Let Academic lead'. This makes Priya the main contact, which step 7 shows.",
    go: ({ go, staffTab }) => {
      go({ role: 'staff', staff: 'staff-claire', caseId: MAYA_ID });
      staffTab('queue');
    },
  },
  {
    title: "Maya's 'Your care team' view",
    say: 'Student → Your care team. Maya sees who is involved, who has asked to see her information, and what each can see.',
    go: ({ go, studentTab }) => {
      go({ role: 'student', student: MAYA_ID });
      studentTab('careteam');
    },
  },
  {
    title: 'Revoke consent in Consent live and watch the staff view lock',
    say: 'Stay in Consent live as Priya. Expand nothing. In the student column, switch Academic Advising off. Read the Live effect bar. Her choice gates what staff see. It cannot un-see what a team already read.',
    go: ({ go }) => go({ role: 'split', student: MAYA_ID, staff: 'staff-priya', caseId: MAYA_ID }),
  },
  {
    title: 'Leader Insights panel',
    say: 'Staff → Insights. Multi-team cases, stories told once, accept rate, time to first contact, overdue tasks, duplicate flags.',
    go: ({ go, staffTab }) => {
      go({ role: 'staff', staff: 'staff-claire', caseId: MAYA_ID });
      staffTab('insights');
    },
  },
];
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest';
const BTN =
  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ' +
  FOCUS;

export const PitchGuide: React.FC = () => {
  const {
    setRoleView,
    setStudentSubTab,
    setStaffSubTab,
    setActiveStudentId,
    setActiveStaffId,
    setSelectedStaffCaseId,
  } = useWaypointStore();
  const [open, setOpen] = useState(false);
  const [allSteps, setAllSteps] = useState(false);
  const [current, setCurrent] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const [done, setDone] = useState<boolean[]>(() => STEPS.map(() => false));

  // Move focus into the dock on open and back to the trigger on close.
  useEffect(() => {
    if (open) closeRef.current?.focus();
    else if (wasOpen.current) triggerRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Tell the page how much room the dock takes (collapsed pill or the measured open dock),
  // so page padding and the Consent live column height stay clear of it.
  useEffect(() => {
    const root = document.documentElement;
    const el = dockRef.current;
    if (!open || !el) {
      root.style.setProperty('--wp-dock-h', '3.75rem');
      return;
    }
    const measure = () => root.style.setProperty('--wp-dock-h', `${Math.ceil(el.getBoundingClientRect().height) + 16}px`);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, allSteps, current]);
  useEffect(
    () => () => {
      document.documentElement.style.removeProperty('--wp-dock-h');
    },
    []
  );

  const nav: Nav = {
    go: ({ role, student, staff, caseId }) => {
      if (student) setActiveStudentId(student);
      if (staff) setActiveStaffId(staff);
      if (caseId) setSelectedStaffCaseId(caseId);
      setRoleView(role);
    },
    studentTab: setStudentSubTab,
    staffTab: setStaffSubTab,
  };

  const doneCount = done.filter(Boolean).length;
  const step = STEPS[current];
  const mark = (i: number, v: boolean) => setDone((d) => d.map((x, j) => (j === i ? v : x)));

  if (!open) {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] print:hidden sm:px-4">
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls="pitch-guide-panel"
          className={`pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-forest px-4 text-sm font-semibold text-cream shadow-editorial hover:bg-forest-hover focus-visible:outline-butter ${FOCUS}`}
        >
          <ListChecks className="h-4 w-4 text-butter" aria-hidden="true" />
          Pitch guide
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] print:hidden">
      <section
        ref={dockRef}
        id="pitch-guide-panel"
        aria-labelledby="pitch-guide-title"
        className="pointer-events-auto flex max-h-[45dvh] w-full max-w-[720px] flex-col overflow-hidden rounded-2xl border border-forest bg-white shadow-editorial"
      >
        <h2 id="pitch-guide-title" className="sr-only">
          Pitch guide
        </h2>

        {allSteps && (
          <ol
            aria-label="All pitch steps"
            tabIndex={0}
            className={`max-h-[min(40dvh,12rem)] min-h-[5.5rem] shrink overflow-y-auto border-b border-cream-border px-3 py-1 ${FOCUS}`}
          >
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className={`flex items-center gap-1 border-b border-cream-border last:border-b-0 ${i === current ? 'bg-pistachio-wash' : ''}`}
              >
                <input
                  id={`pitch-step-${i}`}
                  type="checkbox"
                  checked={done[i]}
                  onChange={() => mark(i, !done[i])}
                  aria-label={`Step ${i + 1} done`}
                  className="h-5 w-5 shrink-0 accent-forest"
                />
                <button
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-current={i === current ? 'step' : undefined}
                  className={`min-h-[44px] flex-1 rounded-lg px-2 py-1.5 text-left text-sm font-semibold text-forest-deep ${done[i] ? 'line-through' : ''} ${FOCUS}`}
                >
                  {i + 1}. {s.title}
                </button>
              </li>
            ))}
          </ol>
        )}

        <div className="min-h-0 overflow-y-auto px-3.5 pb-2.5 pt-2.5">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 text-sm font-semibold text-forest-deep" aria-live="polite">
              <span className="text-forest-muted">
                Step {current + 1} of {STEPS.length}:
              </span>{' '}
              {step.title}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close pitch guide"
              className={`-mr-1.5 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-forest-deep hover:bg-cream-linen ${FOCUS}`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-0.5 text-sm leading-snug text-forest-deep">{step.say}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-3.5 pb-2.5">
          <button
            type="button"
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
            disabled={current === 0}
            className={`${BTN} border border-eucalyptus-input bg-white text-forest-deep hover:bg-cream`}
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => step.go(nav)}
            aria-label={`Go to step ${current + 1}: ${step.title}`}
            className={`${BTN} bg-forest text-cream hover:bg-forest-hover`}
          >
            Go
          </button>
          <button
            type="button"
            onClick={() => {
              mark(current, true);
              setCurrent((c) => Math.min(STEPS.length - 1, c + 1));
            }}
            disabled={current === STEPS.length - 1}
            className={`${BTN} border border-eucalyptus-input bg-white text-forest-deep hover:bg-cream`}
          >
            Next
          </button>
          <button
            type="button"
            onClick={() => setAllSteps((v) => !v)}
            aria-expanded={allSteps}
            className={`${BTN} ml-auto text-forest-deep underline underline-offset-2 hover:bg-cream-linen`}
          >
            All steps
            <span className="font-normal text-forest-muted no-underline">
              ({doneCount}/{STEPS.length} ticked)
            </span>
          </button>
        </div>
      </section>
    </div>
  );
};

export default PitchGuide;

