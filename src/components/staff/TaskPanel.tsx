import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Circle, ListChecks, Lock, Plus } from 'lucide-react';
import { CaseTask, StaffCaseView, StaffUser, StudentCase } from '../../types/waypoint';
import { isTaskOverdue } from '../../engine/careTeam';
import { shiftDays } from '../../store/helpers';
import type { ActionResult, AddTaskInput } from '../../store/useWaypointStore';
import {
  ActionStatus,
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD,
  H3,
  INPUT,
  TeamChip,
  dueLabel,
  firstNameOf,
  leadOf,
  teamShort,
  useActionStatus,
} from './caseShared';

interface Props {
  c: StudentCase;
  view: StaffCaseView;
  staff: StaffUser;
  tasks: CaseTask[];
  simulatedNow: string;
  canWrite: boolean;
  addTask: (input: AddTaskInput) => ActionResult;
  completeTask: (taskId: string) => ActionResult;
}

export const TaskPanel: React.FC<Props> = ({ c, view, staff, tasks, simulatedNow, canWrite, addTask, completeTask }) => {
  const first = firstNameOf(c.name);
  const [title, setTitle] = useState('');
  const [days, setDays] = useState(2);
  const [status, report] = useActionStatus();
  const canSee = view.involvedAs === 'lead' || view.involvedAs === 'contributing' || view.emergencyAccessActive;
  // Minimum necessary: other teams' task titles need an open summary or topics field, or the lead seat.
  const canReadOthersTitles = view.fieldAccess.summary || view.fieldAccess.topics || leadOf(c)?.team === staff.team;

  const mine = tasks
    .filter((t) => t.caseId === c.id)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return new Date(a.dueIso).getTime() - new Date(b.dueIso).getTime();
    });
  const openCount = mine.filter((t) => t.status === 'open').length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = report(addTask({ caseId: c.id, title, dueIso: shiftDays(simulatedNow, days) }));
    if (res.ok) setTitle('');
  };

  return (
    <section aria-labelledby={`tasks-${c.id}`} className={CARD}>
      <h3 id={`tasks-${c.id}`} className={`${H3} flex items-center gap-2`}>
        <ListChecks className="h-5 w-5 text-forest" aria-hidden="true" />
        Tasks
        {canSee && <span className="rounded-full bg-cream-linen px-2 py-0.5 text-xs font-semibold text-forest-deep">{openCount} open</span>}
      </h3>

      {!canSee ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-dashed border-cream-border p-3 text-sm text-forest-muted">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Tasks are shared between the teams working with {first}.
        </p>
      ) : (
        <>
          {mine.length === 0 ? (
            <p className="mt-3 text-sm text-forest-muted">No tasks yet. Add one so nothing slips between teams.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {mine.map((t) => {
                const done = t.status === 'done';
                const overdue = isTaskOverdue(t, simulatedNow);
                const due = dueLabel(t.dueIso, simulatedNow);
                const own = t.team === staff.team;
                const showFull = own || canReadOthersTitles;
                const shownTitle = showFull ? t.title : `Task for ${teamShort(t.team)}`;
                return (
                  <li
                    key={t.id}
                    className={`rounded-xl border p-3 ${overdue ? 'border-terracotta-border bg-terracotta-wash' : done ? 'border-cream-border bg-cream-linen' : 'border-cream-border bg-white'}`}
                  >
                    <div className="flex items-start gap-2">
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 shrink-0 text-forest-muted" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold ${done ? 'text-forest-muted line-through' : 'text-forest-deep'}`}>
                          {shownTitle}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-forest-muted">
                          <TeamChip team={t.team} short />
                          {showFull && <span>{t.ownerName}</span>}
                          {done && (
                            <span className="inline-flex items-center rounded-full border border-pistachio bg-pistachio-wash px-2 py-0.5 text-xs font-semibold text-pistachio-ink">
                              Done
                            </span>
                          )}
                        </p>
                        {!done && (
                          <p className={`mt-1 flex items-center gap-1 text-xs font-semibold ${overdue ? 'text-terracotta-ink' : 'text-forest-muted'}`}>
                            {overdue && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
                            {due.text}
                          </p>
                        )}
                      </div>
                      {!done && (
                        <button
                          type="button"
                          disabled={!own}
                          title={own ? undefined : `Only the owning team can mark this done`}
                          onClick={() => report(completeTask(t.id))}
                          className={BTN_SECONDARY}
                          aria-label={`Mark done: ${shownTitle}`}
                        >
                          Done
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <form onSubmit={submit} className="mt-4 rounded-xl bg-cream-linen/70 p-3" aria-label="Add a task">
            <label htmlFor={`task-title-${c.id}`} className="block text-xs font-semibold text-forest-muted">
              New task for {staff.name}
            </label>
            <input
              id={`task-title-${c.id}`}
              value={title}
              disabled={!canWrite}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Confirm extension with the module lead"
              className={`${INPUT} mt-1 disabled:bg-cream-linen`}
            />
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor={`task-due-${c.id}`} className="block text-xs font-semibold text-forest-muted">
                  Days until due
                </label>
                <input
                  id={`task-due-${c.id}`}
                  type="number"
                  min={0}
                  max={60}
                  value={days}
                  disabled={!canWrite}
                  onChange={(e) => setDays(Math.max(0, Math.min(60, Number(e.target.value) || 0)))}
                  className={`${INPUT} mt-1 min-h-[44px] w-24`}
                />
              </div>
              <button type="submit" disabled={!canWrite || !title.trim()} className={BTN_PRIMARY}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add task
              </button>
            </div>
            {!canWrite && <p className="mt-2 text-sm text-forest-muted">Your team needs to be actively involved to add tasks.</p>}
          </form>
          <ActionStatus status={status} className="mt-2" />
        </>
      )}
    </section>
  );
};
