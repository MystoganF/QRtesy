import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, Mail, Search, Ticket } from 'lucide-react';
import { ApiError } from '@/shared/types/api';
import { registrationsApi } from '../../api/registrationsApi';
import type { RegistrationTicket } from '../../types/registration.types';
import { TicketPassCard } from './TicketPassCard';

const lookupSchema = z.object({
  ticketCode: z.string().trim().min(1, 'Ticket code is required.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Please enter a valid email address.'),
});

type LookupFormValues = z.infer<typeof lookupSchema>;

export function TicketLookupPage() {
  const [searchParams] = useSearchParams();
  const [ticket, setTicket] = useState<RegistrationTicket | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LookupFormValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      ticketCode: searchParams.get('code') ?? '',
      email: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: LookupFormValues) =>
      registrationsApi.lookup(values.ticketCode, values.email),
    onSuccess: (found) => {
      setServerError(null);
      setTicket(found);
    },
    onError: (err) => {
      setTicket(null);
      if (err instanceof ApiError && err.status === 404) {
        setServerError('Ticket not found');
      } else if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to look up ticket right now.');
      }
    },
  });

  const onSubmit = (values: LookupFormValues) => {
    setServerError(null);
    mutation.mutate(values);
  };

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

      {/* Lookup Card */}
      <div className="ct-card mx-auto w-full max-w-md p-5 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
            <Search className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#16243D]">
              Find Your Ticket
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Enter your ticket code and the email address used when registering.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-900"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label htmlFor="lookupCode" className="block text-sm font-semibold text-[#16243D]">
              Ticket Code <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <Ticket className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="lookupCode"
                type="text"
                autoCapitalize="characters"
                placeholder="QRT-XXXXXX"
                aria-invalid={Boolean(errors.ticketCode)}
                {...register('ticketCode')}
                className={`min-h-[46px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 font-mono text-sm uppercase text-[#16243D] placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                  errors.ticketCode
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                }`}
              />
            </div>
            {errors.ticketCode && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.ticketCode.message}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="lookupEmail" className="block text-sm font-semibold text-[#16243D]">
              Registered Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="lookupEmail"
                type="email"
                autoComplete="email"
                placeholder="juan@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
                className={`min-h-[46px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                  errors.email
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                }`}
              />
            </div>
            {errors.email && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.email.message}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={mutation.isPending}
            className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0088EE] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9] active:bg-[#005BA6] disabled:bg-slate-200 disabled:text-slate-500"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Searching Ticket...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" />
                <span>View Ticket Pass</span>
              </>
            )}
          </button>
        </form>
      </div>

      {ticket && <TicketPassCard ticket={ticket} onTicketUpdated={setTicket} />}
    </div>
  );
}