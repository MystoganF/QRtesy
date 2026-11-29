export type AuditAction =
  | 'TICKET_CHECKED_IN'
  | 'CHECKIN_UNDONE'
  | 'WAITLIST_PROMOTED'
  | 'REGISTRATION_CANCELLED'
  | 'EVENT_CLOSED'
  | 'EVENT_CREATED'
  | 'EVENT_UPDATED';

export type AuditCategoryFilter = 'ALL' | 'CHECKINS' | 'WAITLIST_CANCEL' | 'EVENTS';

export interface AuditLogItem {
  id: string;
  eventId: string | null;
  eventTitle: string | null;
  registrationId: string | null;
  actorType: 'STAFF' | 'ATTENDEE' | 'SYSTEM';
  actorLabel: string;
  action: AuditAction;
  summary: string;
  createdAt: string;
  timezone: string;
}

export interface AuditLogPageResponse {
  items: AuditLogItem[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}