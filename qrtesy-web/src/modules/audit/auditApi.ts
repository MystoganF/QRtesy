import { apiClient } from '@/app/apiClient';
import type { AuditCategoryFilter, AuditLogPageResponse } from './audit.types';

export interface ListAuditLogsParams {
  eventId?: string;
  category?: AuditCategoryFilter;
  page?: number;
  size?: number;
}

export const auditApi = {
  listPaginated: ({
    eventId,
    category = 'ALL',
    page = 0,
    size = 5,
  }: ListAuditLogsParams = {}) => {
    const params = new URLSearchParams();
    if (eventId) {
      params.set('eventId', eventId);
    }
    if (category && category !== 'ALL') {
      params.set('category', category);
    }
    params.set('page', String(page));
    params.set('size', String(size));

    return apiClient.get<AuditLogPageResponse>(`/api/staff/audit-logs?${params.toString()}`);
  },
};