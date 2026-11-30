import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  QrCode,
  Ticket,
  XCircle,
} from 'lucide-react';
import { eventsApi } from '@/modules/events/api/eventsApi';
import {
  LiveCheckInCounter,
  LiveCheckInCounterSkeleton,
} from '@/modules/checkin/components/LiveCheckInCounter';
import { QrCameraScanner } from '@/modules/checkin/components/QrCameraScanner';
import {
  ScanFeedbackToast,
  type ScanToastItem,
} from '@/modules/checkin/components/ScanFeedbackToast';
import {
  SearchableEventSelect,
  type SelectableEvent,
} from '@/modules/checkin/components/SearchableEventSelect';
import { formatDateTime, formatEventDate } from '@/shared/lib/dateTime';
import { ApiError } from '@/shared/types/api';
import { checkinApi } from './checkinApi';
import type { ScanTicketResponse } from './checkin.types';

const LAST_CHECKIN_EVENT_KEY = 'qrtesy.staff.checkin.selectedEventId';

function readSavedEventId(): string {
  try {
    return window.localStorage.getItem(LAST_CHECKIN_EVENT_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeSavedEventId(eventId: string): void {
  try {
    if (eventId) {
      window.localStorage.setItem(LAST_CHECKIN_EVENT_KEY, eventId);
    } else {
      window.localStorage.removeItem(LAST_CHECKIN_EVENT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function normalizeTicketInput(raw: string): string {
  if (/^qrt1\./i.test(raw)) {
    const parts = raw.split('.');
    if (parts.length >= 2) {
      parts[0] = 'QRT1';
      parts[1] = parts[1].toUpperCase();
      return parts.join('.');
    }
  }
  return raw.toUpperCase();
}

export function DoorCheckInPage() {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedEventId, setSelectedEventId] = useState<string>(() => readSavedEventId());
  const [ticketCode, setTicketCode] = useState<string>('');
  const [scanResult, setScanResult] = useState<ScanTicketResponse | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<ScanToastItem | null>(null);

  const dismissToast = useCallback(() => setActiveToast(null), []);

  const { data: events, isLoading: loadingEvents } = useQuery({
    queryKey: ['public-events'],
    queryFn: eventsApi.listPublic,
    staleTime: 60_000,
  });

  const activeEvents = useMemo(() => {
    const now = Date.now();
    return (events ?? [])
      .filter((ev) => new Date(ev.endsAt).getTime() >= now)
      .sort((a, b) => {
        const timeDiff = new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
        return timeDiff !== 0 ? timeDiff : a.title.localeCompare(b.title);
      });
  }, [events]);

  const todayEvents = useMemo(() => {
    const todayLabel = formatEventDate(new Date().toISOString());
    return activeEvents.filter((ev) => formatEventDate(ev.startsAt) === todayLabel);
  }, [activeEvents]);

  const resolvedSelectedEvent = useMemo(
    () => activeEvents.find((ev) => ev.id === selectedEventId) ?? null,
    [activeEvents, selectedEventId],
  );

  useEffect(() => {
    if (loadingEvents) return;

    if (activeEvents.length === 0) {
      setSelectedEventId('');
      writeSavedEventId('');
      return;
    }

    if (!resolvedSelectedEvent) {
      const fallbackId = activeEvents[0].id;
      setSelectedEventId(fallbackId);
      writeSavedEventId(fallbackId);
    }
  }, [loadingEvents, activeEvents, resolvedSelectedEvent]);

  const handleSelectEvent = (event: SelectableEvent) => {
    setSelectedEventId(event.id);
    writeSavedEventId(event.id);
    setScanResult(null);
    setRequestError(null);
    setActiveToast(null);
  };

  const scanMutation = useMutation({
    mutationFn: (codeToScan: string) => checkinApi.scanTicket(selectedEventId, codeToScan),
    onSuccess: (data) => {
      setRequestError(null);
      setScanResult(data);
      setActiveToast({ id: Date.now(), kind: 'scan', result: data });
      setTicketCode('');
      if (data.outcome === 'CHECKED_IN') {
        queryClient.invalidateQueries({ queryKey: ['event-attendees', selectedEventId] });
        queryClient.invalidateQueries({ queryKey: ['staff-events'] });
        queryClient.invalidateQueries({ queryKey: ['staff-dashboard'] });
      }
      inputRef.current?.focus({ preventScroll: true });
    },
    onError: (err) => {
      setScanResult(null);
      const message =
        err instanceof ApiError ? err.message : 'Unable to verify ticket right now.';
      setRequestError(message);
      setActiveToast({ id: Date.now(), kind: 'error', message });
      inputRef.current?.focus({ preventScroll: true });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = ticketCode.trim();
    if (!selectedEventId || !trimmed || scanMutation.isPending) return;
    scanMutation.mutate(trimmed);
  };

  const handleCameraScan = (decodedText: string) => {
    const trimmed = decodedText.trim();
    if (!selectedEventId || !trimmed || scanMutation.isPending) return;
    scanMutation.mutate(trimmed);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <ScanFeedbackToast toast={activeToast} onDismiss={dismissToast} />

      {/* Always-present Live Check-in Counter Slot */}
      {loadingEvents || !selectedEventId ? (
        <LiveCheckInCounterSkeleton />
      ) : (
        <LiveCheckInCounter eventId={selectedEventId} />
      )}

      {/* Main Scanner & Manual Entry Card */}
      <section className="ct-card p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
            <QrCode className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#16243D]">
              Door Check-in
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Choose the active event, then scan an attendee QR pass or type the ticket code below.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-5">
          {/* Step 1: Searchable Date-Organized Active Event Selector */}
          <div>
            <label htmlFor="checkinEvent" className="mb-1.5 block text-sm font-semibold text-[#16243D]">
              Active Event
            </label>
            <SearchableEventSelect
              events={activeEvents}
              selectedEvent={resolvedSelectedEvent}
              todayEvents={todayEvents}
              disabled={loadingEvents && activeEvents.length === 0}
              onSelect={handleSelectEvent}
            />
          </div>

          {/* Step 2: Live Camera Scanner */}
          <QrCameraScanner
            onScan={handleCameraScan}
            disabled={!selectedEventId || scanMutation.isPending}
          />

          {/* Step 3: Manual Code Fallback */}
          <form onSubmit={handleSubmit} className="space-y-2">
            <label htmlFor="scanTicketCode" className="block text-sm font-semibold text-[#16243D]">
              Manual Ticket Code
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  id="scanTicketCode"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="characters"
                  disabled={!selectedEventId || scanMutation.isPending}
                  value={ticketCode}
                  onChange={(e) => setTicketCode(normalizeTicketInput(e.target.value))}
                  placeholder="Enter code (e.g., QRT-ZTTZZ5)"
                  className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-3.5 font-mono text-base tracking-wider text-[#16243D] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400 transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15 disabled:bg-slate-100 disabled:text-slate-500"
                />
              </div>

              <button
                type="submit"
                disabled={!selectedEventId || !ticketCode.trim() || scanMutation.isPending}
                className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0088EE] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9] active:bg-[#005BA6] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                {scanMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <QrCode className="h-4 w-4" />
                    <span>Check In</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Persistent Last-Scan Status Card */}
      {requestError && (
        <div
          role="alert"
          className="flex items-start gap-3.5 rounded-2xl border-2 border-rose-300 bg-rose-50 p-5 text-rose-950 shadow-xs"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <XCircle className="h-6 w-6" />
          </span>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
              Check-in Blocked
            </span>
            <p className="mt-1.5 text-sm font-bold text-rose-950">{requestError}</p>
          </div>
        </div>
      )}

      {scanResult && scanResult.outcome === 'CHECKED_IN' && (
        <div
          role="status"
          className="flex items-start gap-3.5 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5 text-emerald-950 shadow-xs"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
              Checked in
            </span>
            <p className="text-xl font-extrabold text-emerald-950">{scanResult.fullName}</p>
            <p className="font-mono text-xs font-semibold text-emerald-800">
              Ticket: {scanResult.ticketCode}
            </p>
          </div>
        </div>
      )}

      {scanResult && scanResult.outcome === 'ALREADY_CHECKED_IN' && (
        <div
          role="status"
          className="flex items-start gap-3.5 rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 text-amber-950 shadow-xs"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <AlertTriangle className="h-7 w-7" />
          </span>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-amber-950">
              Already checked in
            </span>
            <p className="text-xl font-extrabold text-amber-950">{scanResult.fullName}</p>
            {scanResult.checkedInAt && (
              <p className="text-sm font-semibold text-amber-900">
                First checked in: {formatDateTime(scanResult.checkedInAt)}
              </p>
            )}
            <p className="font-mono text-xs font-semibold text-amber-800">
              Ticket: {scanResult.ticketCode}
            </p>
          </div>
        </div>
      )}

      {scanResult &&
        (scanResult.outcome === 'INVALID_TICKET' || scanResult.outcome === 'NOT_CONFIRMED') && (
          <div
            role="alert"
            className="flex items-start gap-3.5 rounded-2xl border-2 border-rose-400 bg-rose-50 p-5 text-rose-950 shadow-xs"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <XCircle className="h-7 w-7" />
            </span>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
                {scanResult.outcome === 'INVALID_TICKET' ? 'Invalid ticket' : scanResult.message}
              </span>
              <p className="text-base font-extrabold text-rose-950">{scanResult.message}</p>
              <p className="font-mono text-xs font-semibold text-rose-800">
                Code scanned: {scanResult.ticketCode}
              </p>
            </div>
          </div>
        )}
    </div>
  );
}