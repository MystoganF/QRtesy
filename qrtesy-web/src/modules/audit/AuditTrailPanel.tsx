import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowUpCircle,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { formatDateTime } from '@/shared/lib/dateTime';
import { auditApi } from './auditApi';
import type { AuditAction } from './audit.types';

interface AuditTrailPanelProps {
  events: Array<{ id: string; title: string }>;
}

const PAGE_SIZE = 10;

type ActionFilter = 'ALL' | 'CHECKINS' | 'WAITLIST_CANCEL' | 'EVENTS';

function ActionBadge({ action }: { action: AuditAction }) {
  switch (action) {
    case 'TICKET_CHECKED_IN':
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          Check-in
        </span>
      );
    case 'CHECKIN_UNDONE':
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          <RotateCcw className="h-3 w-3" />
          Undo Check-in
        </span>
      );
    case 'WAITLIST_PROMOTED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#BAE0FF] bg-[#EBF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0088EE]">
          <ArrowUpCircle className="h-3 w-3" />
          Promoted
        </span>
      );
    case 'REGISTRATION_CANCELLED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
          <XCircle className="h-3 w-3" />
          Cancelled
        </span>
      );
    case 'EVENT_CLOSED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
          <Lock className="h-3 w-3" />
          Event Closed
        </span>
      );
    case 'EVENT_CREATED':
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
          <CalendarPlus className="h-3 w-3" />
          Event Created
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
          <CalendarCheck className="h-3 w-3" />
          Event Updated
        </span>
      );
  }
}

function AuditSkeletonRows() {
  return (
    <div aria-busy="true" aria-label="Loading audit trail" className="divide-y divide-slate-100">
      {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
        <div
          key={idx}
          className="flex flex-col justify-between gap-2.5 py-3.5 sm:flex-row sm:items-center"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-5 w-24 animate-pulse rounded-full bg-slate-200" />
              <div className="h-4 w-64 max-w-full animate-pulse rounded bg-slate-200" />
            </div>
            <div className="h-3 w-44 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-3.5 w-32 animate-pulse rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function AuditTrailPanel({ events }: AuditTrailPanelProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<ActionFilter>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const {
    data: logs,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['staff-audit-logs', selectedEventId],
    queryFn: () => auditApi.listRecent(selectedEventId || undefined, 100),
    refetchInterval: 10000,
  });

  const filteredLogs = useMemo(() => {
    const items = logs ?? [];
    if (actionFilter === 'ALL') return items;
    if (actionFilter === 'CHECKINS') {
      return items.filter(
        (l) => l.action === 'TICKET_CHECKED_IN' || l.action === 'CHECKIN_UNDONE',
      );
    }
    if (actionFilter === 'WAITLIST_CANCEL') {
      return items.filter(
        (l) => l.action === 'WAITLIST_PROMOTED' || l.action === 'REGISTRATION_CANCELLED',
      );
    }
    return items.filter(
      (l) =>
        l.action === 'EVENT_CREATED' ||
        l.action === 'EVENT_UPDATED' ||
        l.action === 'EVENT_CLOSED',
    );
  }, [logs, actionFilter]);

  const totalItems = filteredLogs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  const startItem = totalItems === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(safePage * PAGE_SIZE, totalItems);

  const filterButtons: Array<{ id: ActionFilter; label: string }> = [
    { id: 'ALL', label: 'All Activity' },
    { id: 'CHECKINS', label: 'Check-ins' },
    { id: 'WAITLIST_CANCEL', label: 'Promotions & Cancellations' },
    { id: 'EVENTS', label: 'Event Changes' },
  ];

  return (
    <section className="ct-card space-y-5 p-5 sm:p-6">
      {/* Header & Event Filter */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
            <History className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[#16243D] sm:text-xl">
              System Audit Trail
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Immutable activity log for event changes, door scans, cancellations, and waitlist promotions.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter audit logs by event"
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setCurrentPage(1);
            }}
            className="min-h-[40px] cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#16243D] transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh audit trail"
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-[#0088EE]' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-4">
        {filterButtons.map((btn) => {
          const active = actionFilter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                setActionFilter(btn.id);
                setCurrentPage(1);
              }}
              className={`min-h-[36px] cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-[#0088EE] text-white shadow-2xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]'
              }`}
            >
              {btn.label}
            </button>
          );
        })}
      </div>

      {isError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>Unable to load audit logs.</span>
        </div>
      )}

      {isLoading ? (
        <AuditSkeletonRows />
      ) : paginatedLogs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-10 text-center">
          <p className="text-sm font-bold text-[#16243D]">No recorded actions found</p>
          <p className="mt-1 text-xs text-slate-500">
            Try switching the event or activity filter above.
          </p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-slate-100">
            {paginatedLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 py-3.5 text-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <ActionBadge action={log.action} />
                    <span className="font-semibold text-[#16243D]">{log.summary}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      By <strong className="font-semibold text-slate-700">{log.actorLabel}</strong> (
                      {log.actorType})
                    </span>
                    {log.eventTitle && (
                      <>
                        <span>·</span>
                        <span>{log.eventTitle}</span>
                      </>
                    )}
                  </div>
                </div>

                <span className="shrink-0 font-mono text-[11px] text-slate-500">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>

          {/* 10-Per-Page Pagination Controls */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row">
            <p className="text-xs text-slate-500">
              Showing <span className="font-bold text-[#16243D]">{startItem}</span>–
              <span className="font-bold text-[#16243D]">{endItem}</span> of{' '}
              <span className="font-bold text-[#16243D]">{totalItems}</span> entries
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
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
                      Math.abs(page - safePage) <= 1,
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
                          onClick={() => setCurrentPage(page)}
                          aria-current={page === safePage ? 'page' : undefined}
                          className={`min-h-[36px] min-w-[36px] cursor-pointer rounded-xl px-2.5 text-xs font-bold transition ${
                            page === safePage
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
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}