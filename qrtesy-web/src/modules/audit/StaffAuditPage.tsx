import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '@/modules/events/features/dashboard/dashboardApi';
import { AuditTrailPanel } from './AuditTrailPanel';

export function StaffAuditPage() {
  const { data } = useQuery({
    queryKey: ['staff-dashboard-audit-events'],
    queryFn: () => dashboardApi.getSummary(0, 100),
  });

  const events = (data?.events ?? []).map((ev) => ({
    id: ev.id,
    title: ev.title,
  }));

  return <AuditTrailPanel events={events} />;
}