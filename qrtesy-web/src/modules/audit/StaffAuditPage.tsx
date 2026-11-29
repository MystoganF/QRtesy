import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/modules/events/features/dashboard/dashboardApi';
import { AuditTrailPanel } from './AuditTrailPanel';

export function StaffAuditPage() {
  const { data } = useQuery({
    queryKey: ['staff-dashboard'],
    queryFn: dashboardApi.getSummary,
  });

  const events = (data?.events ?? []).map((ev) => ({
    id: ev.id,
    title: ev.title,
  }));

  return <AuditTrailPanel events={events} />;
}