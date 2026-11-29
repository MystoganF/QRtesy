import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  MapPin,
  QrCode,
  User,
  XCircle,
} from 'lucide-react';
import { formatDateTime, formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';
import { ApiError } from '@/shared/types/api';
import { registrationsApi } from '../../api/registrationsApi';
import type { RegistrationTicket } from '../../types/registration.types';

interface TicketPassCardProps {
  ticket: RegistrationTicket;
  onTicketUpdated?: (updated: RegistrationTicket) => void;
}

export function TicketPassCard({ ticket, onTicketUpdated }: TicketPassCardProps) {
  const queryClient = useQueryClient();
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const cancelMutation = useMutation({
    mutationFn: () => registrationsApi.cancelByAttendee(ticket.ticketCode, ticket.email),
    onSuccess: (updated) => {
      setConfirmingCancel(false);
      setCancelError(null);
      queryClient.invalidateQueries({ queryKey: ['public-events'] });
      queryClient.invalidateQueries({ queryKey: ['event-details', ticket.eventId] });
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['event-attendees', ticket.eventId] });
      onTicketUpdated?.(updated);
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setCancelError(err.message);
      } else {
        setCancelError('Unable to cancel this registration right now.');
      }
    },
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are restricted
    }
  };

  const isCheckedIn = ticket.status === 'CHECKED_IN';
  const isWaitlisted = ticket.status === 'WAITLISTED';
  const isCancelled = ticket.status === 'CANCELLED';
  const canCancel = ticket.status === 'CONFIRMED' || ticket.status === 'WAITLISTED';
  const qrPayload = ticket.qrToken ?? ticket.ticketCode;

  return (
    <article className="ct-card mx-auto w-full max-w-md overflow-hidden">
      {/* Pass Header */}
      <div
        className={`relative overflow-hidden px-5 py-5 text-white sm:px-6 ${
          isCancelled
            ? 'bg-slate-800'
            : isWaitlisted
              ? 'bg-gradient-to-br from-[#16243D] via-[#1E3356] to-[#274472]'
              : 'bg-gradient-to-br from-[#0070C9] via-[#0088EE] to-[#0EA5E9]'
        }`}
      >
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-xl" />

        <div className="relative flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/85">
            <QrCode className="h-3.5 w-3.5" />
            <span>Official Entry Pass</span>
          </span>

          {isCheckedIn ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-emerald-500/25 px-3 py-1 text-xs font-bold text-emerald-100 backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              Checked In
            </span>
          ) : isWaitlisted ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/25 px-3 py-1 text-xs font-bold text-amber-100 backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Waitlisted{ticket.waitlistPosition ? ` · #${ticket.waitlistPosition}` : ''}
            </span>
          ) : isCancelled ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/40 bg-rose-500/25 px-3 py-1 text-xs font-bold text-rose-100 backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-300" />
              Cancelled
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/20 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              Confirmed
            </span>
          )}
        </div>

        <h1 className="relative mt-3 text-lg font-extrabold leading-snug tracking-tight sm:text-xl">
          {ticket.eventTitle}
        </h1>
      </div>

      {/* Scanner-Ready QR Zone with Boarding Pass Cutouts */}
      <div className="relative flex flex-col items-center border-b border-dashed border-slate-200 bg-[#F8FBFF]/60 px-5 py-6 sm:px-6">
        <span
          aria-hidden="true"
          className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full border border-slate-200 bg-[#F6F9FC]"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full border border-slate-200 bg-[#F6F9FC]"
        />

        <div
          className={`rounded-2xl border-2 bg-white p-4 shadow-xs ${
            isCancelled
              ? 'border-slate-200 opacity-50 grayscale'
              : isWaitlisted
                ? 'border-amber-200'
                : 'border-[#BAE0FF]'
          }`}
        >
          <QRCodeSVG
            value={qrPayload}
            size={188}
            level="M"
            fgColor="#16243D"
            bgColor="#FFFFFF"
          />
        </div>

        {/* Monospace Ticket Code + 1-Tap Copy */}
        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 font-mono text-base font-bold tracking-widest text-[#16243D] shadow-2xs sm:text-lg">
            {ticket.ticketCode}
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            aria-label="Copy ticket code"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-[#BAE0FF] hover:bg-[#EBF6FF] hover:text-[#0088EE]"
          >
            {copiedCode ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-2.5 max-w-xs text-center text-xs leading-relaxed text-slate-500">
          {isWaitlisted
            ? 'You are currently queued on the waitlist. Check back via Find Ticket for promotion updates.'
            : isCancelled
              ? 'This pass has been cancelled and cannot be scanned at the door.'
              : 'Show this QR code or ticket code at the entrance for instant check-in.'}
        </p>
      </div>

      {/* Event & Attendee Metadata */}
      <div className="space-y-4 px-5 py-5 sm:px-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 sm:col-span-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
              <User className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Attendee
              </p>
              <p className="truncate text-sm font-bold text-[#16243D]">{ticket.fullName}</p>
              <p className="truncate text-xs text-slate-500">{ticket.email}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Date
              </p>
              <p className="text-xs font-bold text-[#16243D] sm:text-sm">
                {formatEventDate(ticket.eventStartsAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Time (PHT)
              </p>
              <p className="text-xs font-bold text-[#16243D] sm:text-sm">
                {formatTimeRange(ticket.eventStartsAt, ticket.eventEndsAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 sm:col-span-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Venue
              </p>
              <p className="text-xs font-bold text-[#16243D] sm:text-sm">{ticket.eventVenue}</p>
            </div>
          </div>
        </div>

        {/* Status Callouts */}
        {isWaitlisted && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 p-3.5 text-xs leading-relaxed font-medium text-amber-900">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              You are <strong>#{ticket.waitlistPosition ?? 1}</strong> on the waitlist. Door check-in is only enabled once a spot opens and your status becomes <strong>Confirmed</strong>.
            </span>
          </div>
        )}

        {isCancelled && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 text-xs leading-relaxed font-medium text-rose-900">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>
              This registration has been cancelled and is no longer valid for entry.
            </span>
          </div>
        )}

        {isCheckedIn && ticket.checkedInAt && (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs leading-relaxed font-medium text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Checked in on <strong>{formatDateTime(ticket.checkedInAt)}</strong>
            </span>
          </div>
        )}

        {cancelError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{cancelError}</span>
          </div>
        )}

        {/* Self-Service Cancellation */}
        {canCancel && (
          <div className="border-t border-slate-100 pt-4">
            {!confirmingCancel ? (
              <button
                type="button"
                onClick={() => {
                  setCancelError(null);
                  setConfirmingCancel(true);
                }}
                className="min-h-[44px] w-full rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 sm:text-sm"
              >
                Cancel Registration
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/80 p-3.5">
                <p className="text-xs leading-relaxed font-medium text-rose-950">
                  Release your spot? Your seat will be freed immediately and ticket{' '}
                  <span className="font-mono font-bold">{ticket.ticketCode}</span> cannot be reactivated.
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={cancelMutation.isPending}
                    onClick={() => setConfirmingCancel(false)}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  >
                    Keep Pass
                  </button>
                  <button
                    type="button"
                    disabled={cancelMutation.isPending}
                    onClick={() => cancelMutation.mutate()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-rose-700 disabled:opacity-50"
                  >
                    {cancelMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Yes, Cancel</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}