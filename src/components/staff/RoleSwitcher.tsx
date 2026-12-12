import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronsUpDown, Check } from 'lucide-react';
import { DEPARTMENTS_META } from '../../data/seedData';
import { useWaypointStore } from '../../store/useWaypointStore';

export const initialsOf = (name: string): string => {
  const parts = name
    .replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '')
    .trim()
    .split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

export const teamShortName = (team: string): string =>
  DEPARTMENTS_META.find((d) => d.id === team)?.shortName ?? team;

export const teamFullName = (team: string): string =>
  DEPARTMENTS_META.find((d) => d.id === team)?.name ?? team;

export const RoleSwitcher: React.FC = () => {
  const { staffUsers, activeStaffId, activeStaff, setActiveStaffId } = useWaypointStore();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useId();
  const listId = `${uid}-list`;
  const labelId = `${uid}-label`;

  // Flat order = grouped by team, so arrow keys follow what is on screen.
  const groups = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, typeof staffUsers>();
    staffUsers.forEach((u) => {
      if (!map.has(u.team)) {
        map.set(u.team, []);
        order.push(u.team);
      }
      map.get(u.team)!.push(u);
    });
    return order.map((team) => ({ team, users: map.get(team)! }));
  }, [staffUsers]);
  const flat = useMemo(() => groups.flatMap((g) => g.users), [groups]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  // Keep the highlighted option visible while arrowing through the scrolling list.
  useEffect(() => {
    if (!open) return;
    document.getElementById(`${uid}-opt-${flat[highlight]?.id}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, highlight, flat, uid]);

  const openList = () => {
    setHighlight(Math.max(0, flat.findIndex((u) => u.id === activeStaffId)));
    setOpen(true);
  };

  const choose = (idx: number) => {
    const u = flat[idx];
    if (u) setActiveStaffId(u.id);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlight((h) => Math.min(flat.length - 1, h + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlight((h) => Math.max(0, h - 1));
        break;
      case 'Home':
        e.preventDefault();
        setHighlight(0);
        break;
      case 'End':
        e.preventDefault();
        setHighlight(flat.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(highlight);
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        break;
      case 'Tab':
        // Close and hand focus back to the trigger so it is not lost when the list unmounts.
        e.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        break;
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            openList();
          }
        }}
        className="flex min-h-[52px] w-full min-w-[280px] items-center gap-3 rounded-2xl border border-eucalyptus-input bg-white px-3 py-2 text-left shadow-card transition hover:border-forest motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      >
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-semibold text-cream"
        >
          {activeStaff ? initialsOf(activeStaff.name) : '?'}
        </span>
        <span className="min-w-0 flex-1">
          <span id={labelId} className="block text-xs font-semibold uppercase tracking-wider text-forest-muted">
            Working as
          </span>
          <span className="block truncate text-sm font-semibold text-forest-deep">
            {activeStaff?.name ?? 'Choose a role'}
          </span>
          <span className="block truncate text-xs text-forest-muted">
            {activeStaff ? `${teamFullName(activeStaff.team)} · ${activeStaff.title}` : ''}
          </span>
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-forest-muted" aria-hidden="true" />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={0}
          aria-labelledby={labelId}
          aria-activedescendant={`${uid}-opt-${flat[highlight]?.id}`}
          onKeyDown={onListKey}
          className="absolute left-0 z-30 mt-2 max-h-80 w-full min-w-[320px] overflow-auto rounded-2xl border border-cream-border bg-white p-1.5 shadow-editorial focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest"
        >
          {groups.map((g) => (
            <li key={g.team} role="presentation">
              <ul role="group" aria-label={teamFullName(g.team)}>
                <li
                  role="presentation"
                  className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-forest-muted"
                >
                  {teamFullName(g.team)}
                </li>
                {g.users.map((u) => {
                  const idx = flat.indexOf(u);
                  const selected = u.id === activeStaffId;
                  const hi = idx === highlight;
                  return (
                    <li
                      key={u.id}
                      id={`${uid}-opt-${u.id}`}
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setHighlight(idx)}
                      onClick={() => choose(idx)}
                      className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl px-3 py-2 ${
                        hi ? 'bg-eucalyptus-wash outline outline-2 -outline-offset-2 outline-forest' : ''
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pistachio-wash text-xs font-semibold text-pistachio-ink"
                      >
                        {initialsOf(u.name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-forest-deep">{u.name}</span>
                        <span className="block truncate text-xs text-forest-muted">{u.title}</span>
                      </span>
                      {selected && <Check className="h-4 w-4 text-forest" aria-hidden="true" />}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
