import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarCog,
  ClipboardList,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { authApi } from '../api/authApi';

export function RequireStaffAuth() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: staff, isLoading, isError } = useQuery({
    queryKey: ['staff-me'],
    queryFn: authApi.me,
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['staff-me'] });
      navigate('/staff/login', { replace: true });
    },
  });

  if (isLoading) {
    return (
      <div className="ct-card flex min-h-[38vh] flex-col items-center justify-center gap-3 p-8 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EBF6FF] text-[#0088EE]">
          <Loader2 className="h-5 w-5 animate-spin" />
        </span>
        <div>
          <p className="text-sm font-bold text-[#16243D]">Verifying staff session</p>
          <p className="mt-0.5 text-xs text-slate-500">Checking workspace permissions...</p>
        </div>
      </div>
    );
  }

  if (isError || !staff) {
    return <Navigate to="/staff/login" state={{ from: location }} replace />;
  }

  const isOrganizer = staff.role === 'ORGANIZER';

  const isAttendeesRoute =
    location.pathname === '/staff/attendees' || location.pathname.endsWith('/attendees');

  const isRestrictedOrganizerPath =
    (location.pathname.startsWith('/staff/events') && !isAttendeesRoute) ||
    location.pathname.startsWith('/staff/audit');

  if (!isOrganizer && isRestrictedOrganizerPath) {
    return <Navigate to="/staff/checkin" replace />;
  }

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:px-3.5 sm:text-sm',
      isActive
        ? 'bg-[#0088EE] text-white shadow-xs'
        : 'text-slate-600 hover:bg-[#F8FBFF] hover:text-[#0088EE]',
    );

  return (
    <div className="space-y-6">
      {/* Staff Workspace Command Bar */}
      <section aria-label="Staff workspace navigation" className="ct-card p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav
            aria-label="Staff sections"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0"
          >
            <NavLink to="/staff/dashboard" className={tabClass}>
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>Dashboard</span>
            </NavLink>

            {isOrganizer && (
              <NavLink to="/staff/events" end className={tabClass}>
                <CalendarCog className="h-4 w-4 shrink-0" />
                <span>Events</span>
              </NavLink>
            )}

            <NavLink to="/staff/checkin" className={tabClass}>
              <QrCode className="h-4 w-4 shrink-0" />
              <span>Door Check-in</span>
            </NavLink>

            <NavLink
              to="/staff/attendees"
              className={() => tabClass({ isActive: isAttendeesRoute })}
            >
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span>Attendees</span>
            </NavLink>

            {isOrganizer && (
              <NavLink to="/staff/audit" className={tabClass}>
                <History className="h-4 w-4 shrink-0" />
                <span>Audit Trail</span>
              </NavLink>
            )}
          </nav>

          {/* Active Staff Identity & Sign Out */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5 lg:border-t-0 lg:pt-0">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#16243D]">{staff.name}</p>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.2 text-[10px] font-bold uppercase tracking-wide',
                    isOrganizer
                      ? 'bg-[#EBF6FF] text-[#0088EE]'
                      : 'bg-emerald-50 text-emerald-700',
                  )}
                >
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      isOrganizer ? 'bg-[#0088EE]' : 'bg-emerald-500',
                    )}
                  />
                  {isOrganizer ? 'Organizer' : 'Door Staff'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </section>

      <Outlet />
    </div>
  );
}