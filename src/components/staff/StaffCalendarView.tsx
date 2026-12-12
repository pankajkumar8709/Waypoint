import React from 'react';
import { Calendar, CheckCircle2, Lock, User } from 'lucide-react';
import { useWaypointStore } from '../../store/useWaypointStore';

export const StaffCalendarView: React.FC = () => {
  const { counsellors, setSelectedStaffCaseId, setStaffSubTab, activeStaff, getViewForActiveStaff } = useWaypointStore();

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-cream-border bg-white p-6 shadow-editorial">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-forest-deep">
              Counsellor Weekly Calendars
            </h2>
            <p className="mt-1 text-xs text-forest-muted">
              Live availability across counsellors. Reserved emergency slots stay protected for
              severe priority cases only.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-pistachio bg-pistachio-wash px-3 py-1 font-semibold text-pistachio-ink">
              <span className="h-2 w-2 rounded-full bg-forest" /> Available
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cream-border bg-cream-linen px-3 py-1 font-semibold text-forest-deep">
              <span className="h-2 w-2 rounded-full bg-forest-muted" /> Booked
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-lavender-border bg-lavender-wash px-3 py-1 font-semibold text-lavender-ink">
              <span className="h-2 w-2 rounded-full bg-lavender-cta" /> Reserved Emergency
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {counsellors.map((c) => (
            <section
              key={c.id}
              aria-label={`${c.name} schedule`}
              className="rounded-2xl border border-cream-border bg-cream/60 p-4 shadow-card"
            >
              <div className="border-b border-cream-border pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest text-butter">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-forest-deep">{c.name}</h3>
                    <p className="text-xs text-forest-muted">{c.role}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {c.specialisms.map((sp) => (
                    <span
                      key={sp}
                      className="rounded-full border border-cream-border bg-white px-2.5 py-0.5 text-xs font-semibold text-forest-muted"
                    >
                      {sp.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {c.slots.map((slot) => {
                  const isBooked = slot.status === 'booked';
                  const isEmergency = slot.status === 'reserved_emergency';
                  // Student identity only for the slot's own team or staff whose view of that case includes bookings.
                  const canSeeBooking =
                    isBooked &&
                    !!activeStaff &&
                    (c.team === activeStaff.team ||
                      (!!slot.bookedStudentId && !!getViewForActiveStaff(slot.bookedStudentId)?.fieldAccess.bookings));

                  return (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-3 text-xs transition ${
                        isBooked
                          ? 'border-cream-border bg-cream-linen'
                          : isEmergency
                          ? 'border-lavender-border bg-lavender-wash'
                          : 'border-pistachio bg-pistachio-wash'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-forest-deep">
                          <Calendar className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                          {slot.dayLabel} · {slot.timeLabel}
                        </span>
                        {isEmergency && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-lavender-ink">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Emergency Reserve
                          </span>
                        )}
                        {slot.status === 'available' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-pistachio-ink">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Open
                          </span>
                        )}
                      </div>

                      {isBooked && !canSeeBooking && (
                        <p className="mt-1.5 text-forest-muted">
                          <strong className="text-forest-deep">Booked</strong>
                        </p>
                      )}
                      {isBooked && canSeeBooking && slot.bookedStudentName && (
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-forest-muted">
                            Booked: <strong className="text-forest-deep">{slot.bookedStudentName}</strong>
                            {slot.reservedForEmergency ? ' (Priority Emergency)' : ''}
                          </span>
                          {slot.bookedStudentId && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedStaffCaseId(slot.bookedStudentId!);
                                setStaffSubTab('queue');
                              }}
                              className="inline-flex min-h-[44px] items-center font-semibold text-lavender-ink underline underline-offset-2 hover:text-forest-deep"
                            >
                              View case
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
