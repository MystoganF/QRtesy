import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PaginationControls } from '@/shared/components/PaginationControls';
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';
import { eventsApi, type PublicAvailabilityFilter } from '../../api/eventsApi';

const PAGE_SIZE = 6;

export function EventListPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<PublicAvailabilityFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const {
    data,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      'public-events',
      'paginated',
      currentPage,
      debouncedSearch,
      availabilityFilter,
    ],
    queryFn: () =>
      eventsApi.listPublicPaginated({
        page: currentPage - 1,
        size: PAGE_SIZE,
        search: debouncedSearch,
        availability: availabilityFilter,
      }),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (data && data.totalPages > 0 && currentPage > data.totalPages) {
      setCurrentPage(data.totalPages);
    }
  }, [data, currentPage]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (value.trim() === '') {
      setDebouncedSearch('');
    }
    setCurrentPage(1);
  };

  const handleFilterChange = (filter: PublicAvailabilityFilter) => {
    setAvailabilityFilter(filter);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setAvailabilityFilter('ALL');
    setCurrentPage(1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="ct-card p-6 sm:p-8">
          <div className="h-5 w-36 animate-pulse rounded-full bg-[#EBF6FF]" />
          <div className="mt-3 h-9 w-72 max-w-full animate-pulse rounded-xl bg-slate-200" />
          <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-lg bg-slate-100" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <div key={i} className="ct-card h-64 animate-pulse p-6">
              <div className="flex items-center justify-between">
                <div className="h-11 w-11 rounded-xl bg-[#EBF6FF]" />
                <div className="h-6 w-32 rounded-full bg-slate-100" />
              </div>
              <div className="mt-5 h-6 w-3/4 rounded-lg bg-slate-200" />
              <div className="mt-4 space-y-2.5">
                <div className="h-4 w-1/2 rounded bg-slate-100" />
                <div className="h-4 w-2/3 rounded bg-slate-100" />
                <div className="h-4 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="ct-card border-rose-200 bg-rose-50/70 p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3 text-rose-900">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertCircle className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold">Unable to load upcoming events</h2>
              <p className="mt-0.5 text-xs text-rose-700 sm:text-sm">
                Please check your connection and try loading the event schedule again.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0088EE] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0070C9] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const events = data.events;
  const totalItems = data.totalItems;
  const totalPages = Math.max(1, data.totalPages);
  const allUpcomingCount = data.allUpcomingCount;
  const openCount = data.openCount;
  const waitlistCount = data.waitlistCount;

  return (
    <div className="space-y-6">
      {/* CubeTech-Styled Hero & 3-Second Filter Bar */}
      <section className="ct-card relative overflow-hidden p-5 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#0088EE]/8 blur-2xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#BAE0FF] bg-[#EBF6FF] px-3 py-1 text-xs font-semibold text-[#0088EE]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Instant QR Pass · Free Admission</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#16243D] sm:text-3xl">
              Upcoming Events
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Pick an event below to reserve your seat and get an instant QR pass for fast door check-in.
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full lg:w-80">
            <label htmlFor="event-search" className="sr-only">
              Search events by name or venue
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="event-search"
                type="search"
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search event or venue..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-9 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        {allUpcomingCount > 0 && (
          <div className="relative mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => handleFilterChange('ALL')}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                availabilityFilter === 'ALL'
                  ? 'bg-[#0088EE] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#BAE0FF] hover:text-[#16243D]'
              }`}
            >
              <span>All Upcoming</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                  availabilityFilter === 'ALL'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {allUpcomingCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleFilterChange('OPEN')}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                availabilityFilter === 'OPEN'
                  ? 'bg-[#0088EE] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#BAE0FF] hover:text-[#16243D]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Spots Available</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                  availabilityFilter === 'OPEN'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {openCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleFilterChange('WAITLIST')}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                availabilityFilter === 'WAITLIST'
                  ? 'bg-[#0088EE] text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#BAE0FF] hover:text-[#16243D]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span>Waitlist Open</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[11px] ${
                  availabilityFilter === 'WAITLIST'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {waitlistCount}
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Event Cards Grid */}
      {allUpcomingCount === 0 ? (
        <div className="ct-card p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF6FF] text-[#0088EE]">
            <Calendar className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[#16243D]">
            No upcoming events right now
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            New sessions will appear here as soon as organizers publish them. Already registered? Look up your existing pass anytime.
          </p>
          <Link
            to="/ticket/lookup"
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0088EE] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0070C9]"
          >
            <Ticket className="h-4 w-4" />
            <span>Find My Ticket</span>
          </Link>
        </div>
      ) : totalItems === 0 ? (
        <div className="ct-card p-10 text-center">
          <p className="text-base font-bold text-[#16243D]">No matching events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search term or switching availability filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#BAE0FF] bg-[#EBF6FF] px-4 py-2 text-sm font-semibold text-[#0088EE] transition hover:bg-[#DCEEFF]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <div
            className={`grid gap-5 transition-opacity sm:grid-cols-2 ${
              isFetching ? 'opacity-65' : 'opacity-100'
            }`}
          >
            {events.map((event) => {
              const occupancyPct =
                event.capacity > 0
                  ? Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100))
                  : 100;

              return (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="ct-card ct-card-interactive group flex flex-col justify-between p-5 sm:p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088EE]"
                >
                  <div>
                    {/* Top Row: CubeTech Icon Tile + Dot Status Pill */}
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE] transition-colors group-hover:bg-[#0088EE] group-hover:text-white">
                        <Calendar className="h-5 w-5" />
                      </span>

                      {event.full ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Full · Waitlist Open
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {event.remainingSpots} of {event.capacity} spots left
                        </span>
                      )}
                    </div>

                    {/* Event Title */}
                    <h2 className="mt-4 text-lg font-bold tracking-tight text-[#16243D] transition-colors group-hover:text-[#0088EE] sm:text-xl">
                      {event.title}
                    </h2>

                    {/* Schedule & Venue Details */}
                    <div className="mt-3.5 space-y-2 text-sm text-slate-600">
                      <div className="flex items-center gap-2.5">
                        <Calendar className="h-4 w-4 shrink-0 text-[#0088EE]" />
                        <span className="font-medium text-slate-700">
                          {formatEventDate(event.startsAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0 text-[#0088EE]" />
                        <span>{formatTimeRange(event.startsAt, event.endsAt)}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 shrink-0 text-[#0088EE]" />
                        <span className="line-clamp-1">{event.venue}</span>
                      </div>
                    </div>
                  </div>

                  {/* Capacity Bar + CubeTech Arrow CTA */}
                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {event.confirmedCount} / {event.capacity} registered
                        </span>
                      </span>
                      <span>{occupancyPct}% full</span>
                    </div>

                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          event.full ? 'bg-amber-500' : 'bg-[#0088EE]'
                        }`}
                        style={{ width: `${occupancyPct}%` }}
                      />
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-400">
                        {event.full ? 'Queue for next open seat' : 'Instant QR pass'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0088EE] transition-transform group-hover:translate-x-0.5">
                        <span>{event.full ? 'Join Waitlist' : 'Register Now'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            pageSize={PAGE_SIZE}
            itemLabel="events"
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}