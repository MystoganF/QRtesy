import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarPlus,
  Loader2,
  MapPin,
  Pencil,
  Save,
  Users,
  X,
} from 'lucide-react';
import { ApiError } from '@/shared/types/api';
import { eventsApi } from '../../api/eventsApi';
import type { EventStatus, StaffEventItem } from '../../types/event.types';

const eventFormSchema = z
  .object({
    title: z.string().trim().min(2, 'Title is required.').max(160, 'Max 160 characters.'),
    description: z.string().trim().min(5, 'Description is required.'),
    venue: z.string().trim().min(2, 'Venue is required.').max(200, 'Max 200 characters.'),
    eventDate: z.string().min(1, 'Date is required.'),
    startTime: z.string().min(1, 'Start time is required.'),
    endTime: z.string().min(1, 'End time is required.'),
    capacity: z
      .number()
      .refine((val) => !Number.isNaN(val), 'Capacity is required.')
      .int('Capacity must be a whole number.')
      .min(1, 'Capacity must be at least 1.'),
    status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED']),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time.',
    path: ['endTime'],
  });

type EventFormValues = z.infer<typeof eventFormSchema>;

interface EventFormModalProps {
  editingEvent: StaffEventItem | null;
  onClose: () => void;
}

function normalizeTimeInput(raw?: string): string {
  if (!raw) return '13:00';
  return raw.slice(0, 5);
}

export function EventFormModal({ editingEvent, onClose }: EventFormModalProps) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const hasRegistrations = Boolean(
    editingEvent && (editingEvent.occupiedCount > 0 || editingEvent.waitlistCount > 0),
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: editingEvent
      ? {
          title: editingEvent.title,
          description: editingEvent.description,
          venue: editingEvent.venue,
          eventDate: editingEvent.eventDate,
          startTime: normalizeTimeInput(editingEvent.startTime),
          endTime: normalizeTimeInput(editingEvent.endTime),
          capacity: editingEvent.capacity,
          status: editingEvent.status,
        }
      : {
          title: '',
          description: '',
          venue: '',
          eventDate: '',
          startTime: '13:00',
          endTime: '17:00',
          capacity: 30,
          status: 'DRAFT' as EventStatus,
        },
  });

  const mutation = useMutation({
    mutationFn: (values: EventFormValues) =>
      editingEvent
        ? eventsApi.updateEvent(editingEvent.id, values)
        : eventsApi.createEvent(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-events'] });
      queryClient.invalidateQueries({ queryKey: ['staff-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['staff-audit-logs'] });
      queryClient.invalidateQueries({ queryKey: ['public-events'] });
      if (editingEvent) {
        queryClient.invalidateQueries({ queryKey: ['event-details', editingEvent.id] });
      }
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Unable to save event right now.');
      }
    },
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !mutation.isPending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mutation.isPending, onClose]);

  const onSubmit = (values: EventFormValues) => {
    setServerError(null);
    mutation.mutate(values);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !mutation.isPending) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#16243D]/50 p-3 backdrop-blur-xs sm:p-4"
    >
      <div className="ct-card max-h-[92vh] w-full max-w-xl overflow-y-auto bg-white p-5 shadow-2xl sm:p-7">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
              {editingEvent ? <Pencil className="h-5 w-5" /> : <CalendarPlus className="h-5 w-5" />}
            </span>
            <div>
              <h2 id="event-modal-title" className="text-lg font-extrabold text-[#16243D]">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Schedules are saved in Cebu Time (Asia/Manila, PHT).
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={mutation.isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-[#16243D] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Event Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-900 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label htmlFor="evTitle" className="block text-sm font-semibold text-[#16243D]">
              Event Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="evTitle"
              type="text"
              disabled={mutation.isPending}
              {...register('title')}
              placeholder="Cebu Cloud & Backend Workshop"
              aria-invalid={Boolean(errors.title)}
              className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-[#F8FAFC] px-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                errors.title
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
              }`}
            />
            {errors.title && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.title.message}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="evDescription" className="block text-sm font-semibold text-[#16243D]">
              Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="evDescription"
              rows={3}
              disabled={mutation.isPending}
              {...register('description')}
              placeholder="Session details, speakers, and agenda..."
              aria-invalid={Boolean(errors.description)}
              className={`mt-1.5 w-full rounded-xl border bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                errors.description
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                  : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
              }`}
            />
            {errors.description && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.description.message}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="evVenue" className="block text-sm font-semibold text-[#16243D]">
              Venue <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="evVenue"
                type="text"
                disabled={mutation.isPending}
                {...register('venue')}
                placeholder="Ayala Center Cebu, Function Room 2"
                aria-invalid={Boolean(errors.venue)}
                className={`min-h-[44px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-3 ${
                  errors.venue
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                }`}
              />
            </div>
            {errors.venue && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{errors.venue.message}</span>
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="evDate" className="block text-sm font-semibold text-[#16243D]">
                Date (PHT) <span className="text-rose-500">*</span>
              </label>
              <input
                id="evDate"
                type="date"
                disabled={mutation.isPending}
                {...register('eventDate')}
                aria-invalid={Boolean(errors.eventDate)}
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-[#F8FAFC] px-3 text-sm text-[#16243D] transition focus:bg-white focus:outline-none focus:ring-3 ${
                  errors.eventDate
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                }`}
              />
              {errors.eventDate && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.eventDate.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="evStart" className="block text-sm font-semibold text-[#16243D]">
                Start Time <span className="text-rose-500">*</span>
              </label>
              <input
                id="evStart"
                type="time"
                disabled={mutation.isPending}
                {...register('startTime')}
                aria-invalid={Boolean(errors.startTime)}
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-[#F8FAFC] px-3 text-sm text-[#16243D] transition focus:bg-white focus:outline-none focus:ring-3 ${
                  errors.startTime
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                }`}
              />
              {errors.startTime && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.startTime.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="evEnd" className="block text-sm font-semibold text-[#16243D]">
                End Time <span className="text-rose-500">*</span>
              </label>
              <input
                id="evEnd"
                type="time"
                disabled={mutation.isPending}
                {...register('endTime')}
                aria-invalid={Boolean(errors.endTime)}
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-[#F8FAFC] px-3 text-sm text-[#16243D] transition focus:bg-white focus:outline-none focus:ring-3 ${
                  errors.endTime
                    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                    : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                }`}
              />
              {errors.endTime && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.endTime.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="evCapacity" className="block text-sm font-semibold text-[#16243D]">
                Seat Capacity <span className="text-rose-500">*</span>
                {editingEvent && (
                  <span className="ml-1.5 text-xs font-normal text-slate-500">
                    ({editingEvent.occupiedCount} registered)
                  </span>
                )}
              </label>
              <div className="relative mt-1.5">
                <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="evCapacity"
                  type="number"
                  min={1}
                  disabled={mutation.isPending}
                  {...register('capacity', { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.capacity)}
                  className={`min-h-[44px] w-full rounded-xl border bg-[#F8FAFC] pl-10 pr-3.5 text-sm font-semibold text-[#16243D] transition focus:bg-white focus:outline-none focus:ring-3 ${
                    errors.capacity
                      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                      : 'border-slate-200 focus:border-[#0088EE] focus:ring-[#0088EE]/15'
                  }`}
                />
              </div>
              {errors.capacity && (
                <p className="mt-1.5 text-xs font-medium text-rose-600">
                  {errors.capacity.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="evStatus" className="block text-sm font-semibold text-[#16243D]">
                Visibility Status <span className="text-rose-500">*</span>
              </label>
              <select
                id="evStatus"
                disabled={mutation.isPending}
                {...register('status')}
                className="mt-1.5 min-h-[44px] w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#16243D] transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15"
              >
                <option value="DRAFT" disabled={hasRegistrations}>
                  Draft {hasRegistrations ? '(Unavailable with registrations)' : '(Hidden)'}
                </option>
                <option value="PUBLISHED">Published (Open to public)</option>
                <option value="CLOSED">Closed (Registrations stopped)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0088EE] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9] active:bg-[#005BA6] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>{editingEvent ? 'Save Changes' : 'Create Event'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}