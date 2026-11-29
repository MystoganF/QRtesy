import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  Hourglass,
  Loader2,
  RotateCcw,
  Search,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient } from '@/app/apiClient';
import { authApi } from '@/modules/auth/api/authApi';
import { eventsApi } from '@/modules/events/api/eventsApi';
import { registrationsApi } from '@/modules/registrations/api/registrationsApi';
import { formatDateTime, formatEventDate } from '@/shared/lib/dateTime';
import { ApiError } from '@/shared/types/api';
import { attendeesApi } from './attendeesApi';
import type { AttendeeItem, AttendeeStatusFilter } from './attendees.types';

const PAGE_SIZE = 5;
const STORAGE_KEY = 'qrtesy.staff.attendees.state';

interface PersistedRosterState {
  eventId: string;
  statusFilter: AttendeeStatusFilter;
  searchQuery: string;
  page: number;
}

function readPersistedState(): PersistedRosterState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedRosterState>;
    if (!parsed.eventId || typeof parsed.eventId !== 'string') return null;
    return {
      eventId: parsed.eventId,
      statusFilter: parsed.statusFilter ?? 'ALL',
      searchQuery: typeof parsed.searchQuery === 'string' ? parsed.searchQuery : '',
      page: typeof parsed.page === 'number' && parsed.page >= 1 ? parsed.page : 1,
    };
  } catch {
    return null;
  }
}

function writePersistedState(state: PersistedRosterState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

function RosterKpiSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading attendance metrics" className="grid gap-4 sm:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="ct-card flex items-center justify-between p-5">
          <div className="space-y-2">
            <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200" />
            <div className="h-7 w-24 animate-pulse rounded-lg bg-slate-200" />
          </div>
          <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function RosterTableSkeletonRows() {
  return (
    <>
      {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
        <tr key={idx}>
          <td className="px-4 py-3.5 sm:pl-6">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
          </td>
          <td className="px-4 py-3.5">
            <div className="h-3.5 w-44 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-3.5">
            <div className="h-3.5 w-28 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-3.5">
            <div className="h-5 w-24 animate-pulse rounded-md bg-slate-200" />
          </td>
          <td className="px-4 py-3.5">
            <div className="h-3.5 w-32 animate-pulse rounded bg-slate-100" />
          </td>
          <td className="px-4 py-3.5">
            <div className="h-5 w-24 animate-pulse rounded-full bg-slate-100" />
          </td>
          <td className="px-4 py-3.5 text-right sm:pr-6">
            <div className="ml-auto h-7 w-20 animate-pulse rounded-lg bg-slate-100" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function StaffAttendeesPage() {
  const { eventId: routeEventId } = useParams<{ eventId?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [initialState] = useState<PersistedRosterState | null>(() => {
    const saved = readPersistedState();
    if (routeEventId) {
      if (saved && saved.eventId === routeEventId) {
        return saved;
      }
      return {
        eventId: routeEventId,
        statusFilter: 'ALL',
        searchQuery: '',
        page: 1,
      };
    }
    return saved;
  });

  const [selectedEventId, setSelectedEventId] = useState<string>(
    routeEventId ?? initialState?.eventId ?? '',
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialState?.searchQuery ?? '');
  const [statusFilter, setStatusFilter] = useState<AttendeeStatusFilter>(
    initialState?.statusFilter ?? 'ALL',
  );
  const [currentPage, setCurrentPage] = useState<number>(initialState?.page ?? 1);
  const [actionError, setActionError] = useState<string | null>(null);
  const [attendeeToCancel, setAttendeeToCancel] = useState<AttendeeItem | null>(null);
  const [attendeeToUndo, setAttendeeToUndo] = useState<AttendeeItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const { data: staff } = useQuery({
    queryKey: ['staff-me'],
    queryFn: authApi.me,
  });

  const isOrganizer = staff?.role === 'ORGANIZER';

  const { data: events, isLoading: loadingEvents } = useQuery({
    queryKey: ['staff-events'],
    queryFn: eventsApi.listStaffAll,
  });

  // Sync route param or fallback to persisted/first event
  useEffect(() => {
    if (routeEventId) {
      if (routeEventId !== selectedEventId) {
        const saved = readPersistedState();
        setSelectedEventId(routeEventId);
        if (saved && saved.eventId === routeEventId) {
          setStatusFilter(saved.statusFilter);
          setSearchQuery(saved.searchQuery);
          setCurrentPage(saved.page);
        } else {
          setStatusFilter('ALL');
          setSearchQuery('');
          setCurrentPage(1);
        }
      }
      return;
    }

    if (selectedEventId) {
      navigate(`/staff/events/${selectedEventId}/attendees`, { replace: true });
      return;
    }

    if (events && events.length > 0) {
      const firstId = events[0].id;
      setSelectedEventId(firstId);
      navigate(`/staff/events/${firstId}/attendees`, { replace: true });
    }
  }, [routeEventId, events, selectedEventId, navigate]);

  // Persist active roster filters & page across navigation tabs
  useEffect(() => {
    if (!selectedEventId) return;
    writePersistedState({
      eventId: selectedEventId,
      statusFilter,
      searchQuery,
      page: currentPage,
    });
  }, [selectedEventId, statusFilter, searchQuery, currentPage]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
  } = useQuery({
    queryKey: ['event-attendees', selectedEventId, searchQuery, statusFilter, currentPage],
    queryFn: () =>
      attendeesApi.listByEvent({
        eventId: selectedEventId,
        query: searchQuery,
        status: statusFilter,
        page: currentPage - 1,
        size: PAGE_SIZE,
      }),
    enabled: Boolean(selectedEventId),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (data && data.totalPages > 0 && currentPage > data.totalPages) {
      setCurrentPage(data.totalPages);
    }
  }, [data, currentPage]);

  const promoteMutation = useMutation({
    mutationFn: (registrationId: string) =>
      apiClient.post(`/api/staff/registrations/${registrationId}/promote`),
    onSuccess: () => {
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['event-attendees', selectedEventId] });
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['staff-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['staff-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['public-events'] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to promote waitlisted attendee.');
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (registrationId: string) => registrationsApi.cancelByStaff(registrationId),
    onSuccess: () => {
      setAttendeeToCancel(null);
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['event-attendees', selectedEventId] });
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['staff-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['staff-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['public-events'] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to cancel registration.');
      }
    },
  });

  const undoCheckInMutation = useMutation({
    mutationFn: (registrationId: string) => attendeesApi.undoCheckIn(registrationId),
    onSuccess: () => {
      setAttendeeToUndo(null);
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['event-attendees', selectedEventId] });
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['staff-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['staff-audit-logs'] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to undo check-in right now.');
      }
    },
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (attendeeToCancel && !cancelMutation.isPending) {
        setAttendeeToCancel(null);
      }
      if (attendeeToUndo && !undoCheckInMutation.isPending) {
        setAttendeeToUndo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [attendeeToCancel, attendeeToUndo, cancelMutation.isPending, undoCheckInMutation.isPending]);

  const handleEventChange = (nextId: string) => {
    setSelectedEventId(nextId);
    setSearchQuery('');
    setStatusFilter('ALL');
    setCurrentPage(1);
    setAttendeeToCancel(null);
    setAttendeeToUndo(null);
    setActionError(null);
    navigate(`/staff/events/${nextId}/attendees`, { replace: true });
  };

  const handleExportCsv = async () => {
    if (!selectedEventId) return;
    setActionError(null);
    setIsExporting(true);
    try {
      await attendeesApi.exportCsv(selectedEventId, searchQuery);
    } catch {
      setActionError('Unable to export CSV right now.');
    } finally {
      setIsExporting(false);
    }
  };

  const attendees = data?.attendees ?? [];
  const totalItems = data?.totalItems ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalItems);

  const allTotalCount = data
    ? data.confirmedCount + data.checkedInCount + data.waitlistedCount + data.cancelledCount
    : 0;

  const filterTabs: Array<{ id: AttendeeStatusFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'All', count: allTotalCount },
    { id: 'CONFIRMED', label: 'Confirmed', count: data?.confirmedCount ?? 0 },
    { id: 'CHECKED_IN', label: 'Checked In', count: data?.checkedInCount ?? 0 },
    { id: 'WAITLISTED', label: 'Waitlisted', count: data?.waitlistedCount ?? 0 },
    { id: 'CANCELLED', label: 'Cancelled', count: data?.cancelledCount ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls Card */}
      <section className="ct-card space-y-5 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
              <ClipboardList className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#16243D] sm:text-2xl">
                Attendee Roster
              </h1>
              <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                Search registrations, manage waitlist promotions, undo accidental scans, or export CSV.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedEventId || isExporting}
            onClick={handleExportCsv}
            className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#16243D] shadow-2xs transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#0088EE]" />
            ) : (
              <Download className="h-4 w-4 text-[#0088EE]" />
            )}
            <span>Export CSV</span>
          </button>
        </div>

        {/* Event Selector & Search Bar */}
        <div className="grid gap-3.5 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div>
            <label htmlFor="attendeeEventSelect" className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              Active Event
            </label>
            <div className="relative mt-1.5">
              <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0088EE]" />
              <select
                id="attendeeEventSelect"
                value={selectedEventId}
                disabled={loadingEvents}
                onChange={(e) => handleEventChange(e.target.value)}
                className="min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-3.5 text-sm font-semibold text-[#16243D] transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15"
              >
                {(events ?? []).map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} ({formatEventDate(ev.startsAt)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="attendeeSearch" className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              Search Roster
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="attendeeSearch"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Filter by attendee name, email, or ticket code..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15"
              />
            </div>
          </div>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="ct-card flex items-center gap-3 border-rose-200 bg-rose-50/90 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>{actionError}</span>
        </div>
      )}

      {/* 3 Roster KPI Cards */}
      {isLoading ? (
        <RosterKpiSkeleton />
      ) : (
        data && (
          <section aria-label="Roster summary" className="grid gap-4 sm:grid-cols-3">
            <div className="ct-card flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Registered / Capacity
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-[#16243D]">
                  {data.totalOccupied}{' '}
                  <span className="text-sm font-semibold text-slate-400">/ {data.capacity}</span>
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
                <Users className="h-5 w-5" />
              </span>
            </div>

            <div className="ct-card flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Checked In / Registered
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">
                  {data.checkedInCount}{' '}
                  <span className="text-sm font-semibold text-slate-400">/ {data.totalOccupied}</span>
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </span>
            </div>

            <div className="ct-card flex items-center justify-between p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Waitlisted Queue
                </p>
                <p className="mt-1.5 text-2xl font-extrabold text-amber-600">
                  {data.waitlistedCount}
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Hourglass className="h-5 w-5" />
              </span>
            </div>
          </section>
        )
      )}

      {isError && (
        <div
          role="alert"
          className="ct-card flex items-center gap-3 border-rose-200 bg-rose-50/90 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>Unable to load attendees for this event.</span>
        </div>
      )}

      {/* Main Roster Table Card */}
      <section className="ct-card overflow-hidden">
        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-[#F8FAFC]/70 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#0088EE] text-white shadow-2xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive Data Table */}
        <div className={`overflow-x-auto transition-opacity ${isFetching && !isLoading ? 'opacity-65' : 'opacity-100'}`}>
          <table className="min-w-full divide-y divide-slate-200/80 text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5 sm:pl-6">Attendee</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Mobile</th>
                <th className="px-4 py-3.5">Ticket Code</th>
                <th className="px-4 py-3.5">Registered At</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right sm:pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {isLoading ? (
                <RosterTableSkeletonRows />
              ) : attendees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <p className="text-sm font-bold text-[#16243D]">
                      No matching registrations found
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Try clearing the search query or switching the status filter above.
                    </p>
                  </td>
                </tr>
              ) : (
                attendees.map((row) => {
                  const canCancel =
                    isOrganizer && (row.status === 'CONFIRMED' || row.status === 'WAITLISTED');
                  const canPromote =
                    isOrganizer &&
                    row.status === 'WAITLISTED' &&
                    row.waitlistPosition === 1 &&
                    (data?.remainingSpots ?? 0) > 0;
                  const isCheckedIn = row.status === 'CHECKED_IN';

                  return (
                    <tr
                      key={row.registrationId}
                      className="transition-colors hover:bg-[#F8FBFF]/80"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[#16243D] sm:pl-6">
                        {row.fullName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600 sm:text-sm">
                        {row.email}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600">
                        {row.mobile}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-bold text-[#16243D]">
                          {row.ticketCode}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-500">
                        {formatDateTime(row.registeredAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {isCheckedIn ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              Checked in
                              {row.checkedInAt ? ` · ${formatDateTime(row.checkedInAt)}` : ''}
                            </span>
                          </span>
                        ) : row.status === 'WAITLISTED' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            <Hourglass className="h-3.5 w-3.5" />
                            <span>
                              Waitlisted{row.waitlistPosition ? ` · #${row.waitlistPosition}` : ''}
                            </span>
                          </span>
                        ) : row.status === 'CANCELLED' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Cancelled</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BAE0FF] bg-[#EBF6FF] px-2.5 py-0.5 text-xs font-semibold text-[#0088EE]">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Confirmed</span>
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right sm:pr-6">
                        {isCheckedIn ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setAttendeeToUndo(row);
                            }}
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/80 px-2.5 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Undo Check-in</span>
                          </button>
                        ) : canCancel ? (
                          <div className="inline-flex items-center gap-1.5">
                            {canPromote && (
                              <button
                                type="button"
                                disabled={promoteMutation.isPending}
                                onClick={() => promoteMutation.mutate(row.registrationId)}
                                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl border border-[#BAE0FF] bg-[#EBF6FF] px-2.5 py-1 text-xs font-semibold text-[#0088EE] transition hover:bg-[#DCEEFF] disabled:opacity-50"
                              >
                                <ArrowUpCircle className="h-3.5 w-3.5" />
                                <span>Promote</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                setAttendeeToCancel(row);
                              }}
                              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-xl border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50"
                            >
                              <span>Cancel</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5-Per-Page Server Pagination Footer */}
        {!isLoading && totalItems > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3.5 sm:flex-row sm:px-6">
            <p className="text-xs text-slate-500">
              Showing <span className="font-bold text-[#16243D]">{startItem}</span>–
              <span className="font-bold text-[#16243D]">{endItem}</span> of{' '}
              <span className="font-bold text-[#16243D]">{totalItems}</span> attendees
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
      </section>

      {/* Custom Undo Check-in Modal */}
      {attendeeToUndo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="undo-checkin-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !undoCheckInMutation.isPending) {
              setAttendeeToUndo(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16243D]/50 p-4 backdrop-blur-xs"
        >
          <div className="ct-card w-full max-w-md bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <RotateCcw className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="undo-checkin-modal-title" className="text-base font-extrabold text-[#16243D]">
                    Undo Door Check-in?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Revert <strong className="text-[#16243D]">{attendeeToUndo.fullName}</strong> (
                    <span className="font-mono font-bold text-[#16243D]">
                      {attendeeToUndo.ticketCode}
                    </span>
                    ) back to <strong>Confirmed</strong> status? Their pass can be scanned again at
                    the entrance.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={undoCheckInMutation.isPending}
                onClick={() => setAttendeeToUndo(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-[#16243D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={undoCheckInMutation.isPending}
                onClick={() => setAttendeeToUndo(null)}
                className="min-h-[42px] cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
              >
                Keep Checked In
              </button>
              <button
                type="button"
                disabled={undoCheckInMutation.isPending}
                onClick={() => undoCheckInMutation.mutate(attendeeToUndo.registrationId)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-amber-700 disabled:opacity-50 sm:text-sm"
              >
                {undoCheckInMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Yes, Undo Check-in</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Cancel Registration Modal */}
      {attendeeToCancel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-reg-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !cancelMutation.isPending) {
              setAttendeeToCancel(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16243D]/50 p-4 backdrop-blur-xs"
        >
          <div className="ct-card w-full max-w-md bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <XCircle className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="cancel-reg-modal-title" className="text-base font-extrabold text-[#16243D]">
                    Cancel Attendee Registration?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Cancel <strong className="text-[#16243D]">{attendeeToCancel.fullName}</strong> (
                    <span className="font-mono font-bold text-[#16243D]">
                      {attendeeToCancel.ticketCode}
                    </span>
                    )? Their seat will be released immediately and this ticket code cannot be
                    reactivated.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => setAttendeeToCancel(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-[#16243D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => setAttendeeToCancel(null)}
                className="min-h-[42px] cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
              >
                Keep Registration
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(attendeeToCancel.registrationId)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50 sm:text-sm"
              >
                {cancelMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Yes, Cancel Registration</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}