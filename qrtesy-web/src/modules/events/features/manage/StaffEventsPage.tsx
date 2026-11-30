import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarCog,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';
import { ApiError } from '@/shared/types/api';
import { eventsApi } from '../../api/eventsApi';
import type { EventStatus, StaffEventItem } from '../../types/event.types';
import { EventFormModal } from './EventFormModal';

const PAGE_SIZE = 5;
const STAFF_EVENTS_STATE_STORAGE_KEY = 'qrtesy.staff.events.page';

interface PersistedStaffEventsState {
  page: number;
  search: string;
}

function readSavedState(): PersistedStaffEventsState {
  try {
    const raw = window.sessionStorage.getItem(STAFF_EVENTS_STATE_STORAGE_KEY);
    if (!raw) return { page: 1, search: '' };

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'number') {
      return {
        page: Number.isInteger(parsed) && parsed >= 1 ? parsed : 1,
        search: '',
      };
    }
    if (parsed && typeof parsed === 'object') {
      const candidate = parsed as Partial<PersistedStaffEventsState>;
      return {
        page:
          typeof candidate.page === 'number' &&
          Number.isInteger(candidate.page) &&
          candidate.page >= 1
            ? candidate.page
            : 1,
        search: typeof candidate.search === 'string' ? candidate.search : '',
      };
    }
    return { page: 1, search: '' };
  } catch {
    return { page: 1, search: '' };
  }
}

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

function EventsListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading events" className="space-y-4">
      {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
        <div key={idx} className="ct-card space-y-4 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="h-5 w-60 max-w-full animate-pulse rounded bg-slate-200" />
                <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="h-3.5 w-28 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-32 animate-pulse rounded bg-slate-100" />
                <div className="h-3.5 w-44 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
            <div className="flex gap-2">
              <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-9 w-20 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-9 w-20 animate-pulse rounded-xl bg-slate-100" />
            </div>
          </div>
          <div className="h-1.5 w-full animate-pulse rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function StaffEventsPage() {
  const queryClient = useQueryClient();
  const [initialState] = useState<PersistedStaffEventsState>(readSavedState);
  const [currentPage, setCurrentPage] = useState<number>(initialState.page);
  const [searchInput, setSearchInput] = useState<string>(initialState.search);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(initialState.search.trim());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<StaffEventItem | null>(null);
  const [eventToClose, setEventToClose] = useState<StaffEventItem | null>(null);
  const [closeError, setCloseError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        STAFF_EVENTS_STATE_STORAGE_KEY,
        JSON.stringify({ page: currentPage, search: searchInput }),
      );
    } catch {
      // Ignore storage errors in restricted browser contexts
    }
  }, [currentPage, searchInput]);

  const { data, isLoading, isFetching, isError } = useQuery({
    queryKey: ['staff-events', 'paginated', currentPage, debouncedSearch],
    queryFn: () => eventsApi.listStaffPaginated(currentPage - 1, PAGE_SIZE, debouncedSearch),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (data && data.totalPages > 0 && currentPage > data.totalPages) {
      setCurrentPage(data.totalPages);
    }
  }, [data, currentPage]);

  const closeMutation = useMutation({
    mutationFn: (eventId: string) => eventsApi.closeEvent(eventId),
    onSuccess: (_data, eventId) => {
      setCloseError(null);
      setEventToClose(null);
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['staff-event-options'] });
      queryClient.invalidateQueries({ queryKey: ['staff-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['staff-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['public-events'] });
      queryClient.invalidateQueries({ queryKey: ['event-details', eventId] });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setCloseError(err.message);
      } else {
        setCloseError('Unable to close this event right now.');
      }
    },
  });

  useEffect(() => {
    if (!eventToClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !closeMutation.isPending) {
        setEventToClose(null);
        setCloseError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [eventToClose, closeMutation.isPending]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (value.trim() === '') {
      setDebouncedSearch('');
    }
    setCurrentPage(1);
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setModalOpen(true);
  };

  const openEditModal = (event: StaffEventItem) => {
    setEditingEvent(event);
    setModalOpen(true);
  };

  const events = data?.events ?? [];
  const totalItems = data?.totalItems ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(currentPage * PAGE_SIZE, totalItems);
  const hasActiveSearch = debouncedSearch.length > 0;

  return (
    <div className="space-y-6">
      {/* Page Header & Search */}
      <section className="ct-card space-y-4 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
              <CalendarCog className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#16243D] sm:text-2xl">
                Manage Events
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                Create new events, publish drafts, adjust capacities, or close registration.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0088EE] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9] active:bg-[#005BA6]"
          >
            <Plus className="h-4 w-4" />
            <span>New Event</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="border-t border-slate-100 pt-4">
          <label htmlFor="staff-events-search" className="sr-only">
            Search events by title or venue
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="staff-events-search"
              type="search"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search events by title or venue..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-10 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {isError && (
        <div
          role="alert"
          className="ct-card flex items-center gap-3 border-rose-200 bg-rose-50/90 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>Unable to load events.</span>
        </div>
      )}

      {isLoading ? (
        <EventsListSkeleton />
      ) : events.length === 0 ? (
        hasActiveSearch ? (
          <div className="ct-card p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF6FF] text-[#0088EE]">
              <Search className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-extrabold text-[#16243D]">
              No matching events found
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
              No events matched <span className="font-semibold text-[#16243D]">“{debouncedSearch}”</span>.
              Try searching a different title or venue.
            </p>
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#BAE0FF] bg-[#EBF6FF] px-4 py-2 text-sm font-bold text-[#0088EE] transition hover:bg-[#DCEEFF]"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="ct-card p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF6FF] text-[#0088EE]">
              <Calendar className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-base font-extrabold text-[#16243D]">No events created yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500 sm:text-sm">
              Create your first event to start accepting attendee registrations and generating QR passes.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0088EE] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9]"
            >
              <Plus className="h-4 w-4" />
              <span>Create First Event</span>
            </button>
          </div>
        )
      ) : (
        <>
          <div className={`space-y-4 transition-opacity ${isFetching ? 'opacity-65' : 'opacity-100'}`}>
            {events.map((event) => {
              const fillPercent =
                event.capacity > 0
                  ? Math.min(100, Math.round((event.occupiedCount / event.capacity) * 100))
                  : 0;

              return (
                <article key={event.id} className="ct-card space-y-4 p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-extrabold text-[#16243D] sm:text-lg">
                          {event.title}
                        </h2>
                        <StatusBadge status={event.status} />
                        {event.waitlistCount > 0 && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            +{event.waitlistCount} waitlisted
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#0088EE]" />
                          {formatEventDate(event.startsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#0088EE]" />
                          {formatTimeRange(event.startsAt, event.endsAt)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#0088EE]" />
                          {event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#16243D]">
                          <Users className="h-3.5 w-3.5 text-[#0088EE]" />
                          <span>
                            {event.occupiedCount} / {event.capacity} seats ({fillPercent}%)
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/staff/events/${event.id}/attendees`}
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]"
                      >
                        <ClipboardList className="h-3.5 w-3.5 text-[#0088EE]" />
                        <span>Attendees</span>
                      </Link>

                      {event.status !== 'CLOSED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(event)}
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#0088EE]" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setCloseError(null);
                              setEventToClose(event);
                            }}
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Close</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Occupancy Bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        fillPercent >= 100 ? 'bg-amber-500' : 'bg-[#0088EE]'
                      }`}
                      style={{ width: `${fillPercent}%` }}
                    />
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

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <EventFormModal
          editingEvent={editingEvent}
          onClose={() => setModalOpen(false)}
        />
      )}

      {/* Custom Close Event Confirmation Modal */}
      {eventToClose && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-event-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !closeMutation.isPending) {
              setEventToClose(null);
              setCloseError(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#16243D]/50 p-4 backdrop-blur-xs"
        >
          <div className="ct-card w-full max-w-md bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <Lock className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="close-event-modal-title" className="text-base font-extrabold text-[#16243D]">
                    Close Event Registration?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Closing <strong className="text-[#16243D]">{eventToClose.title}</strong> will
                    immediately stop new registrations and waitlist sign-ups. Existing confirmed
                    passes can still be checked in at the door.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={closeMutation.isPending}
                onClick={() => {
                  setEventToClose(null);
                  setCloseError(null);
                }}
                aria-label="Dismiss confirmation"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-[#16243D]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {closeError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{closeError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={closeMutation.isPending}
                onClick={() => {
                  setEventToClose(null);
                  setCloseError(null);
                }}
                className="min-h-[42px] cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
              >
                Keep Open
              </button>
              <button
                type="button"
                disabled={closeMutation.isPending}
                onClick={() => closeMutation.mutate(eventToClose.id)}
                className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50 sm:text-sm"
              >
                {closeMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Yes, Close Event</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}