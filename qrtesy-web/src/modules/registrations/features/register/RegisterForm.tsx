import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Clock, Loader2, Mail, Phone, Ticket, User } from 'lucide-react';
import { ApiError } from '@/shared/types/api';
import { registrationsApi } from '../../api/registrationsApi';

const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must not exceed 120 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Please enter a valid email address.'),
  mobile: z
    .string()
    .trim()
    .regex(
      /^09\d{9}$/,
      'Enter an 11-digit Philippine mobile number starting with 09 (e.g., 09171234567).',
    ),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

interface RegisterFormProps {
  eventId: string;
  disabled: boolean;
  isWaitlist?: boolean;
}

export function RegisterForm({ eventId, disabled, isWaitlist = false }: RegisterFormProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', mobile: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: RegisterFormValues) =>
      registrationsApi.register({ eventId, ...values }),
    onSuccess: (ticket) => {
      queryClient.invalidateQueries({ queryKey: ['public-events'] });
      queryClient.invalidateQueries({ queryKey: ['event-details', eventId] });
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['event-attendees', eventId] });
      navigate(`/ticket/${encodeURIComponent(ticket.ticketCode)}`, {
        state: { ticket },
      });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            if (field === 'fullName' || field === 'email' || field === 'mobile') {
              setError(field, { message });
            }
          });
        }
        setServerError(err.message);
      } else {
        setServerError('Something went wrong while registering. Please try again.');
      }
    },
  });

  const onSubmit = (values: RegisterFormValues) => {
    setServerError(null);
    mutation.mutate(values);
  };

  const isLocked = disabled || mutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{serverError}</span>
        </div>
      )}

      {/* Full Name */}
      <div>
        <label htmlFor="fullName" className="block text-sm font-semibold text-[#16243D]">
          Full Name <span className="text-rose-500">*</span>
        </label>
        <div className="relative mt-1.5">
          <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            disabled={isLocked}
            placeholder="Juan Dela Cruz"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
            {...register('fullName')}
            className={`min-h-[46px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
              errors.fullName
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
            }`}
          />
        </div>
        {errors.fullName && (
          <p id="fullName-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.fullName.message}</span>
          </p>
        )}
      </div>

      {/* Email Address */}
      <div>
        <label htmlFor="email" className="block text-sm font-semibold text-[#16243D]">
          Email Address <span className="text-rose-500">*</span>
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="email"
            type="email"
            autoComplete="email"
            disabled={isLocked}
            placeholder="juan@example.com"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : 'email-hint'}
            {...register('email')}
            className={`min-h-[46px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
              errors.email
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
            }`}
          />
        </div>
        {errors.email ? (
          <p id="email-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.email.message}</span>
          </p>
        ) : (
          <p id="email-hint" className="mt-1 text-xs text-slate-500">
            Used to send your ticket link and verify ticket lookup.
          </p>
        )}
      </div>

      {/* Mobile Number */}
      <div>
        <label htmlFor="mobile" className="block text-sm font-semibold text-[#16243D]">
          Mobile Number (PH) <span className="text-rose-500">*</span>
        </label>
        <div className="relative mt-1.5">
          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            maxLength={11}
            disabled={isLocked}
            placeholder="09171234567"
            aria-invalid={Boolean(errors.mobile)}
            aria-describedby={errors.mobile ? 'mobile-error' : 'mobile-hint'}
            {...register('mobile')}
            className={`min-h-[46px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 font-mono text-sm text-[#16243D] placeholder:font-sans placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
              errors.mobile
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
            }`}
          />
        </div>
        {errors.mobile ? (
          <p id="mobile-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{errors.mobile.message}</span>
          </p>
        ) : (
          <p id="mobile-hint" className="mt-1 text-xs text-slate-500">
            11 digits starting with <span className="font-mono font-semibold text-slate-700">09</span> (no spaces or dashes).
          </p>
        )}
      </div>

      {/* Primary Action Button */}
      <button
        type="submit"
        disabled={isLocked}
        className={`mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm transition focus:outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none ${
          isWaitlist
            ? 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 focus-visible:ring-amber-500/30'
            : 'bg-[#0088EE] hover:bg-[#0070C9] active:bg-[#005BA6] focus-visible:ring-[#0088EE]/30'
        }`}
      >
        {mutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{isWaitlist ? 'Joining Waitlist...' : 'Securing Your Spot...'}</span>
          </>
        ) : disabled ? (
          <span>Registration Closed</span>
        ) : isWaitlist ? (
          <>
            <Clock className="h-4 w-4" />
            <span>Join Waitlist</span>
          </>
        ) : (
          <>
            <Ticket className="h-4 w-4" />
            <span>Register for Free</span>
          </>
        )}
      </button>
    </form>
  );
}