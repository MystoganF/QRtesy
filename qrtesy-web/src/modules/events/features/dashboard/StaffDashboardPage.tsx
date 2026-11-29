import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarCog,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  History,
  Hourglass,
  Loader2,
  MapPin,
  QrCode,
  UserX,
  Users,
} from 'lucide-react';
import { authApi } from '@/modules/auth/api/authApi';
import { attendeesApi } from '@/modules/registrations/features/attendees/attendeesApi';
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';
import type { EventStatus } from '../../types/event.types';
import { dashboardApi } from './dashboardApi';

const PAGE_SIZE = 5;

function StatusBadge({ status }: { status: EventStatus }) {
  if (status === 'PUBLISHED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Published
      </span>
    );
  }
  if (status === 'DRAFT') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Draft
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
      Closed
    </span>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading operations dashboard" className="space-y-6">
      {/* Header Skeleton */}
      <div className="ct-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-40 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-10 w-36 animate-pulse rounded-xl bg-slate-100" />
        </div>
      </div>

      {/* 5 KPI Cards Skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="ct-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div className="h-3.5 w-24 animate-pulse rounded bg-slate-200" />
              <div className="h-9 w-9 animate-pulse rounded-xl bg-slate-100" />
            </div>
            <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        ))}
      </div>

      {/* Event Breakdown Skeleton */}
      <div className="space-y-4">
        <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="ct-card space-y-4 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-56 animate-pulse rounded bg-slate-200" />
                  <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
                </div>
                <div className="h-3.5 w-72 max-w-full animate-pulse rounded bg-slate-100" />
              </div>
              <div className="flex gap-2">
                <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <div className="h-3.5 w-32 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-36 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StaffDashboardPage() {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [exportingEventId, setExportingEventId] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const { data: staff } = useQuery({
    queryKey: ['staff-me'],
    queryFn: authApi.me,
  });

  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: ['staff-dashboard', currentPage],
    queryFn: () => dashboardApi.getSummary(currentPage - 1, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (data && data.totalPages > 0 && currentPage > data.totalPages) {
      setCurrentPage(data.totalPages);
    }
  }, [data, currentPage]);

  const isOrganizer = staff?.role === 'ORGANIZER';

  const handleExportCsv = async (eventId: string) => {
    setExportError(null);
    setExportingEventId(eventId);
    try {
      await attendeesApi.exportCsv(eventId);
    } catch {
      setExportError('Unable to export CSV right now. Please try again.');
    } finally {
      setExportingEventId(null);
    }
  };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="ct-card flex items-center gap-3 border-rose-200 bg-rose-50/90 p-5 text-sm font-medium text-rose-900"
      >
        <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
        <span>Unable to load dashboard summary.</span>
      </div>
    );
  }

  const totalItems = data.totalItems;
  const totalPages = Math.max(1, data.totalPages);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalItems);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="ct-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#16243D] sm:text-2xl">
            Operations Dashboard
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Live registration occupancy, door check-in progress, and no-show metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/staff/checkin"
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0088EE] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#0070C9] active:bg-[#005BA6] sm:text-sm"
          >
            <QrCode className="h-4 w-4" />
            <span>Open Door Check-in</span>
          </Link>

          {isOrganizer && (
            <>
              <Link
                to="/staff/events"
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] sm:text-sm"
              >
                <CalendarCog className="h-4 w-4 text-[#0088EE]" />
                <span>Manage Events</span>
              </Link>

              <Link
                to="/staff/audit"
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] sm:text-sm"
              >
                <History className="h-4 w-4 text-[#0088EE]" />
                <span>Audit Trail</span>
              </Link>
            </>
          )}
        </div>
      </section>

      {/* 5 KPI Summary Cards */}
      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="ct-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Events
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
              <Calendar className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-[#16243D]">{data.totalEvents}</p>
          <p className="mt-1 text-xs text-slate-500">
            {data.publishedEvents} published · {data.draftEvents} draft · {data.closedEvents} closed
          </p>
        </div>

        <div className="ct-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Registered
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-[#16243D]">
            {data.totalOccupied}{' '}
            <span className="text-sm font-semibold text-slate-400">/ {data.totalCapacity}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Confirmed + checked-in seats</p>
        </div>

        <div className="ct-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Check-In Rate
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-emerald-600">
            {data.overallCheckInRatePercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {data.totalCheckedIn} of {data.totalOccupied} checked in
          </p>
        </div>

        <div className="ct-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              No-Shows
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <UserX className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-rose-600">{data.totalNoShows}</p>
          <p className="mt-1 text-xs text-slate-500">Unscanned after event start</p>
        </div>

        <div className="ct-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Waitlist
            </p>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Hourglass className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-amber-600">{data.totalWaitlisted}</p>
          <p className="mt-1 text-xs text-slate-500">Queued across full events</p>
        </div>
      </section>

      {exportError && (
        <div
          role="alert"
          className="ct-card flex items-center gap-3 border-rose-200 bg-rose-50/90 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>{exportError}</span>
        </div>
      )}

      {/* Event Breakdown */}
      <section aria-label="Event breakdown" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#16243D] sm:text-lg">Event Breakdown</h2>
          <span className="text-xs font-semibold text-slate-500">
            {totalItems} {totalItems === 1 ? 'event' : 'events'}
          </span>
        </div>

        {data.events.length === 0 ? (
          <div className="ct-card p-10 text-center text-sm text-slate-500">
            No events created yet.
          </div>
        ) : (
          <>
            <div className={`space-y-4 transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}>
              {data.events.map((ev) => {
                const fillPercent =
                  ev.capacity > 0 ? Math.min(100, Math.round((ev.occupiedCount / ev.capacity) * 100)) : 0;

                return (
                  <article key={ev.id} className="ct-card space-y-4 p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-[#16243D]">{ev.title}</h3>
                          <StatusBadge status={ev.status} />
                          {ev.hasStarted && (
                            <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                              {ev.noShowCount} no-show{ev.noShowCount === 1 ? '' : 's'}
                            </span>
                          )}
                          {ev.waitlistCount > 0 && (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                              +{ev.waitlistCount} waitlisted
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-[#0088EE]" />
                            {formatEventDate(ev.startsAt)} · {formatTimeRange(ev.startsAt, ev.endsAt)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#0088EE]" />
                            {ev.venue}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/staff/events/${ev.id}/attendees`}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]"
                        >
                          <ClipboardList className="h-3.5 w-3.5 text-[#0088EE]" />
                          <span>Attendees</span>
                        </Link>

                        <button
                          type="button"
                          disabled={exportingEventId === ev.id}
                          onClick={() => handleExportCsv(ev.id)}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {exportingEventId === ev.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0088EE]" />
                          ) : (
                            <Download className="h-3.5 w-3.5 text-[#0088EE]" />
                          )}
                          <span>Export CSV</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#16243D]">
                          Occupancy: {ev.occupiedCount} / {ev.capacity} ({fillPercent}%)
                        </span>
                        <span className="font-semibold text-emerald-600">
                          Checked in: {ev.checkedInCount} / {ev.occupiedCount} ({ev.checkInRatePercent}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            fillPercent >= 100 ? 'bg-amber-500' : 'bg-[#0088EE]'
                          }`}
                          style={{ width: `${fillPercent}%` }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* 5-Per-Page Server Pagination Controls */}
            {totalItems > 0 && (
              <div className="ct-card flex flex-col items-center justify-between gap-3 px-4 py-3.5 sm:flex-row sm:px-6">
                <p className="text-xs text-slate-500">
                  Showing <span className="font-bold text-[#16243D]">{startItem}</span>–
                  <span className="font-bold text-[#16243D]">{endItem}</span> of{' '}
                  <span className="font-bold text-[#16243D]">{totalItems}</span> events
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage <= 1 || isFetching}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1)
                      .filter(
                        (page) =>
                          page === 1 ||
                          page === totalPages ||
                          Math.abs(page - currentPage) <= 1,
                      )
                      .map((page, idx, arr) => {
                        const prev = arr[idx - 1];
                        const showEllipsis = prev !== undefined && page - prev > 1;
                        return (
                          <span key={page} className="inline-flex items-center gap-1">
                            {showEllipsis && (
                              <span className="px-1 text-xs font-semibold text-slate-400">…</span>
                            )}
                            <button
                              type="button"
                              disabled={isFetching}
                              onClick={() => setCurrentPage(page)}
                              aria-current={page === currentPage ? 'page' : undefined}
                              className={`min-h-[36px] min-w-[36px] cursor-pointer rounded-xl px-2.5 text-xs font-bold transition ${
                                page === currentPage
                                  ? 'bg-[#0088EE] text-white shadow-2xs'
                                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]'
                              }`}
                            >
                              {page}
                            </button>
                          </span>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages || isFetching}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}