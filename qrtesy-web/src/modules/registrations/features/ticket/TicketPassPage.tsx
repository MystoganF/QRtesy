import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Search, ShieldCheck } from 'lucide-react';
import { TicketPassCard } from './TicketPassCard';
import type { RegistrationTicket } from '../../types/registration.types';

export function TicketPassPage() {
  const { ticketCode = '' } = useParams<{ ticketCode: string }>();
  const location = useLocation();
  const initialTicket = (location.state as { ticket?: RegistrationTicket } | null)?.ticket ?? null;
  const [ticket, setTicket] = useState<RegistrationTicket | null>(initialTicket);

  if (ticket) {
    return (
      <div className="space-y-6">
        <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#16243D] shadow-2xs transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE] sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4 text-[#0088EE]" />
            <span>All Events</span>
          </Link>

          <Link
            to="/ticket/lookup"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#BAE0FF] bg-[#EBF6FF] px-3.5 py-2 text-xs font-semibold text-[#0088EE] transition hover:bg-[#DCEEFF] sm:text-sm"
          >
            <Search className="h-4 w-4" />
            <span>Look Up Another</span>
          </Link>
        </div>

        <TicketPassCard ticket={ticket} onTicketUpdated={setTicket} />
      </div>
    );
  }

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

      <div className="ct-card mx-auto w-full max-w-md p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EBF6FF] text-[#0088EE]">
          <ShieldCheck className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-lg font-extrabold text-[#16243D] sm:text-xl">
          Verify Your Email to View Pass
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          For attendee privacy, confirm the email address registered with ticket{' '}
          <span className="inline-block rounded-lg border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 font-mono text-xs font-bold text-[#16243D]">
            {ticketCode}
          </span>
          .
        </p>

        <Link
          to={`/ticket/lookup?code=${encodeURIComponent(ticketCode)}`}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0088EE] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9] active:bg-[#005BA6]"
        >
          <Search className="h-4 w-4" />
          <span>Continue to Ticket Lookup</span>
        </Link>
      </div>
    </div>
  );
}