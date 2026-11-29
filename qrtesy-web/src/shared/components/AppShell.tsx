import type { ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CalendarDays, QrCode, Search, ShieldCheck } from 'lucide-react';

interface AppShellProps {
  children?: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { pathname } = useLocation();
  const isStaffRoute = pathname.startsWith('/staff') && pathname !== '/staff/login';

  return (
    <div className="ct-page-backdrop min-h-screen overflow-x-hidden flex flex-col">
      {/* Floating CubeTech-style Navigation Pill */}
      <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-6 sm:pt-4">
        <div
          className="mx-auto flex max-w-6xl items-center justify-between gap-1.5 rounded-2xl border border-slate-200/90 bg-white/95 px-2.5 py-2 backdrop-blur-md sm:gap-3 sm:px-6 sm:py-2.5"
          style={{ boxShadow: 'var(--ct-shadow-nav)' }}
        >
          {/* Brand Identity */}
          <Link
            to="/"
            className="group flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl pr-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0088EE] sm:gap-2.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0088EE] text-white shadow-sm transition-transform duration-150 group-hover:scale-105 sm:h-10 sm:w-10">
              <QrCode className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.2} />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-extrabold tracking-tight text-[#16243D] sm:text-lg leading-none">
                QRtesy
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block mt-0.5">
                Event Pass & Check-in
              </span>
            </div>
          </Link>

          {/* Direct 1-Tap Navigation */}
          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex min-h-[42px] items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:gap-1.5 sm:px-3.5 sm:text-sm ${
                  isActive
                    ? 'bg-[#EBF6FF] text-[#0088EE]'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#16243D]'
                }`
              }
            >
              <CalendarDays className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Events</span>
            </NavLink>

            <NavLink
              to="/ticket/lookup"
              className={({ isActive }) =>
                `inline-flex min-h-[42px] items-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors sm:gap-1.5 sm:px-3.5 sm:text-sm ${
                  isActive
                    ? 'border-[#BAE0FF] bg-[#EBF6FF] text-[#0088EE]'
                    : 'border-slate-200 bg-white text-[#16243D] hover:border-[#BAE0FF] hover:bg-[#F8FBFF]'
                }`
              }
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-[#0088EE] sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Find Ticket</span>
              <span className="sm:hidden">Ticket</span>
            </NavLink>

            <Link
              to="/staff/dashboard"
              aria-current={isStaffRoute ? 'page' : undefined}
              className={`inline-flex min-h-[42px] items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold text-white shadow-sm transition-all sm:gap-1.5 sm:px-4 sm:text-sm ${
                isStaffRoute
                  ? 'bg-[#005BA6] ring-2 ring-[#0088EE]/30'
                  : 'bg-[#0088EE] hover:bg-[#0070C9] active:bg-[#005BA6]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Staff</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 sm:py-9">
        {children ?? <Outlet />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70 px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
          <div className="flex items-center gap-2 font-medium text-slate-600">
            <span className="inline-block h-2 w-2 rounded-full bg-[#0088EE]" />
            <span>QRtesy Event Registration & Door Check-in</span>
          </div>
          <span>All schedules displayed in Cebu Time (Asia/Manila, PHT)</span>
        </div>
      </footer>
    </div>
  );
}