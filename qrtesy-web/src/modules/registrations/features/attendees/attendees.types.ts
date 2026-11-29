export type AttendeeStatusFilter =
  | 'ALL'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'WAITLISTED'
  | 'CANCELLED';

export interface AttendeeItem {
  registrationId: string;
  ticketCode: string;
  fullName: string;
  email: string;
  mobile: string;
  status: 'CONFIRMED' | 'CHECKED_IN' | 'WAITLISTED' | 'CANCELLED';
  registeredAt: string;
  checkedInAt: string | null;
  waitlistPosition?: number | null;
}

export interface EventAttendeesResponse {
  eventId: string;
  eventTitle: string;
  eventVenue: string;
  eventStartsAt: string;
  eventEndsAt: string;
  timezone: string;
  capacity: number;
  confirmedCount: number;
  checkedInCount: number;
  cancelledCount: number;
  totalOccupied: number;
  remainingSpots: number;
  waitlistedCount: number;
  attendees: AttendeeItem[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}