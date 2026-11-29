import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { RegisterForm } from '@/modules/registrations/features/register/RegisterForm';
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';
import { eventsApi } from '../../api/eventsApi';

function EventDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading event details" className="space-y-6">
      {/* Back Button Skeleton */}
      <div>
        <div className="h-11 w-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Event Overview Skeleton (7 cols) */}
        <section className="ct-card space-y-6 p-5 sm:p-8 lg:col-span-7">
          {/* Status & Pass Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="h-7 w-36 animate-pulse rounded-full bg-slate-200" />
            <div className="h-7 w-28 animate-pulse rounded-full bg-slate-100" />
          </div>

          {/* Title & Description */}
          <div className="space-y-3">
            <div className="h-8 w-4/5 animate-pulse rounded-lg bg-slate-200 sm:h-9" />
            <div className="space-y-2 pt-1">
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
            </div>
          </div>

          {/* Date, Time & Venue Tiles */}
          <div className="grid gap-3.5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-12 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5 sm:col-span-2">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-14 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-60 max-w-full animate-pulse rounded bg-slate-200" />
              </div>
            </div>
          </div>

          {/* Seat Capacity Progress Bar */}
          <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-2 w-full animate-pulse rounded-full bg-slate-100" />
          </div>

          {/* Trust Highlights */}
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-36 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
          </div>
        </section>

        {/* Right Column: Registration Form Skeleton (5 cols) */}
        <aside className="ct-card space-y-5 p-5 sm:p-7 lg:col-span-5">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" />
            </div>
          </div>

          <div className="space-y-4 pt-1">
            {[1, 2, 3].map((field) => (
              <div key={field} className="space-y-1.5">
                <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                <div className="h-[46px] w-full animate-pulse rounded-xl bg-slate-100" />
              </div>
            ))}

            <div className="pt-1">
              <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>();

  const { data: event, isLoading, isError } = useQuery({
    queryKey: ['event-details', eventId],
    queryFn: () => eventsApi.getDetails(eventId!),
    enabled: Boolean(eventId),
  });

  if (isLoading) {
    return <EventDetailsSkeleton />;
  }

  if (isError || !event) {
    return (
      <div className="space-y-4">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#16243D] transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF]"
        >
          <ArrowLeft className="h-4 w-4 text-[#0088EE]" />
          <span>Back to Events</span>
        </Link>

        <div
          role="alert"
          className="ct-card flex items-start gap-3 border-rose-200 bg-rose-50/80 p-5 text-sm text-rose-900"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-bold">Event not found</h1>
            <p className="mt-0.5 text-rose-700">
              This event may have been removed or is not yet open for public viewing.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const isEnded = new Date(event.endsAt).getTime() < Date.now();
  const isRegistrationClosed = isEnded || event.status !== 'PUBLISHED';
  const occupancyPct =
    event.capacity > 0
      ? Math.min(100, Math.round((event.confirmedCount / event.capacity) * 100))
      : 100;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#16243D] shadow-2xs transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]"
        >
          <ArrowLeft className="h-4 w-4 text-[#0088EE]" />
          <span>Back to Upcoming Events</span>
        </Link>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Event Overview & Logistics (7 cols) */}
        <section className="ct-card space-y-6 p-5 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2.5">
            {isEnded ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                Event Ended
              </span>
            ) : event.status !== 'PUBLISHED' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
                Registration Closed
              </span>
            ) : event.full ? (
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

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BAE0FF] bg-[#EBF6FF] px-3 py-1 text-xs font-semibold text-[#0088EE]">
              <Ticket className="h-3.5 w-3.5" />
              Free QR Pass
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#16243D] sm:text-3xl">
              {event.title}
            </h1>
            {event.description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                {event.description}
              </p>
            )}
          </div>

          <div className="grid gap-3.5 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
                <Calendar className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Date
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#16243D]">
                  {formatEventDate(event.startsAt)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
                <Clock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Time (Cebu / PHT)
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#16243D]">
                  {formatTimeRange(event.startsAt, event.endsAt)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5 sm:col-span-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Venue
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#16243D]">{event.venue}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-semibold sm:text-sm">
              <span className="inline-flex items-center gap-2 text-[#16243D]">
                <Users className="h-4 w-4 text-[#0088EE]" />
                <span>
                  {event.confirmedCount} of {event.capacity} spots filled
                </span>
              </span>
              <span className={event.full ? 'text-amber-700' : 'text-[#0088EE]'}>
                {event.full ? 'Capacity Reached' : `${event.remainingSpots} available`}
              </span>
            </div>

            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  event.full ? 'bg-amber-500' : 'bg-[#0088EE]'
                }`}
                style={{ width: `${occupancyPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#0088EE]" />
              <span>Instant digital QR ticket</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-[#0088EE]" />
              <span>Email confirmation sent</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#0088EE]" />
              <span>Look up anytime with email</span>
            </span>
          </div>
        </section>

        {/* Right Column: Registration Card (5 cols) */}
        <aside className="ct-card p-5 sm:p-7 lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex items-start gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isRegistrationClosed
                  ? 'bg-slate-100 text-slate-500'
                  : event.full
                    ? 'bg-amber-50 text-amber-600'
                    : 'bg-[#EBF6FF] text-[#0088EE]'
              }`}
            >
              {event.full && !isRegistrationClosed ? (
                <Clock className="h-5 w-5" />
              ) : (
                <Ticket className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#16243D]">
                {isRegistrationClosed
                  ? 'Registration Closed'
                  : event.full
                    ? 'Join the Waitlist'
                    : 'Claim Your Free Ticket'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
                {isRegistrationClosed
                  ? 'This event is no longer accepting new registrations.'
                  : event.full
                    ? 'All confirmed seats are taken. Enter your details below to reserve your place in line.'
                    : 'Complete the form below to reserve your seat and generate your QR pass immediately.'}
              </p>
            </div>
          </div>

          {event.full && !isRegistrationClosed && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Waitlist passes cannot be scanned at the door until a seat opens and your status becomes <strong>Confirmed</strong>.
              </span>
            </div>
          )}

          <div className="mt-5">
            <RegisterForm
              eventId={event.id}
              disabled={isRegistrationClosed}
              isWaitlist={event.full}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}