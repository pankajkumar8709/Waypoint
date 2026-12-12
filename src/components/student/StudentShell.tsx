import React from 'react';
import {
  ClipboardList,
  Home,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { StudentSubTab, useWaypointStore } from '../../store/useWaypointStore';
import { CheckInQuiz } from './CheckInQuiz';
import { MessagesPanel } from './MessagesPanel';
import { SelfHelpStudio } from './SelfHelpStudio';
import { StudentHome } from './StudentHome';
import { TellItOncePassport } from './TellItOncePassport';

export const StudentShell: React.FC = () => {
  const {
    studentSubTab,
    setStudentSubTab,
    activeStudent,
    messages,
    backfillOffers,
    backfillHighlight,
    clearBackfillHighlight,
  } = useWaypointStore();

  const unreadMessages = messages.filter(
    (m) => m.studentId === activeStudent.id && !m.read
  ).length;
  const pendingBackfills = backfillOffers.filter(
    (o) => o.offeredToStudentId === activeStudent.id && o.status === 'pending'
  ).length;

  const navItems: { id: StudentSubTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'My Care', icon: <Home className="h-4 w-4" aria-hidden="true" /> },
    {
      id: 'quiz',
      label: 'Check-in',
      icon: <ClipboardList className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: 'tips',
      label: 'Self-Help',
      icon: <Sparkles className="h-4 w-4" aria-hidden="true" />,
    },
    {
      id: 'messages',
      label: 'Messages',
      icon: <Mail className="h-4 w-4" aria-hidden="true" />,
      badge: unreadMessages + pendingBackfills || undefined,
    },
    {
      id: 'passport',
      label: 'Passport',
      icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" />,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Mobile-first editorial pill navigation */}
      <nav
        aria-label="Student sections"
        className="mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-cream-border bg-cream-linen p-1.5 shadow-card"
      >
        {navItems.map((item) => {
          const active = studentSubTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStudentSubTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-forest text-cream shadow-card'
                  : 'text-forest hover:bg-cream'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-0.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                    active
                      ? 'bg-butter text-forest-deep'
                      : 'bg-lavender-cta text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {backfillHighlight && backfillHighlight.freedBy === activeStudent.name && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pistachio bg-pistachio-wash px-4 py-3 text-xs text-pistachio-ink shadow-card"
        >
          <span>
            <strong>Zero wasted capacity:</strong> Your cancelled {backfillHighlight.freedSlotLabel}{' '}
            slot was automatically offered to the next student waiting for care (identities kept
            confidential).
          </span>
          <button
            type="button"
            onClick={clearBackfillHighlight}
            className="font-semibold underline underline-offset-2 hover:text-forest-deep"
          >
            Dismiss
          </button>
        </div>
      )}

      {studentSubTab === 'home' && <StudentHome onNavigate={setStudentSubTab} />}
      {studentSubTab === 'quiz' && <CheckInQuiz />}
      {studentSubTab === 'tips' && <SelfHelpStudio />}
      {studentSubTab === 'messages' && <MessagesPanel onNavigate={setStudentSubTab} />}
      {studentSubTab === 'passport' && <TellItOncePassport />}
    </div>
  );
};
