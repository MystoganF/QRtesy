import { apiClient } from '@/app/apiClient';
import type {
  EventDetails,
  PublicEventSummary,
  SaveEventPayload,
  StaffEventItem,
} from '../types/event.types';

export type PublicAvailabilityFilter = 'ALL' | 'OPEN' | 'WAITLIST';

export interface EventPickerOption {
  id: string;
  title: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  status?: string;
}

export interface PublicEventsPageResponse {
  events: PublicEventSummary[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
  allUpcomingCount: number;
  openCount: number;
  waitlistCount: number;
}

export interface StaffEventsPageResponse {
  events: StaffEventItem[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export const eventsApi = {
  listPublic: () => apiClient.get<PublicEventSummary[]>('/api/events'),
  listPublicOptions: () => apiClient.get<EventPickerOption[]>('/api/events/options'),
  listPublicPaginated: (params: {
    page?: number;
    size?: number;
    search?: string;
    availability?: PublicAvailabilityFilter;
  }) => {
    const query = new URLSearchParams();
    query.set('page', String(params.page ?? 0));
    query.set('size', String(params.size ?? 6));
    if (params.search && params.search.trim().length > 0) {
      query.set('search', params.search.trim());
    }
    if (params.availability && params.availability !== 'ALL') {
      query.set('availability', params.availability);
    }
    return apiClient.get<PublicEventsPageResponse>(`/api/events/paginated?${query.toString()}`);
  },
  getDetails: (eventId: string) => apiClient.get<EventDetails>(`/api/events/${eventId}`),

  listStaffAll: () => apiClient.get<StaffEventItem[]>('/api/staff/events'),
  listStaffOptions: () => apiClient.get<EventPickerOption[]>('/api/staff/events/options'),
  listStaffPaginated: (page = 0, size = 5, search?: string) => {
    const query = new URLSearchParams();
    query.set('page', String(page));
    query.set('size', String(size));
    if (search && search.trim().length > 0) {
      query.set('search', search.trim());
    }
    return apiClient.get<StaffEventsPageResponse>(
      `/api/staff/events/paginated?${query.toString()}`,
    );
  },
  createEvent: (payload: SaveEventPayload) =>
    apiClient.post<StaffEventItem>('/api/staff/events', payload),
  updateEvent: (eventId: string, payload: SaveEventPayload) =>
    apiClient.put<StaffEventItem>(`/api/staff/events/${eventId}`, payload),
  closeEvent: (eventId: string) =>
    apiClient.patch<StaffEventItem>(`/api/staff/events/${eventId}/close`),
};