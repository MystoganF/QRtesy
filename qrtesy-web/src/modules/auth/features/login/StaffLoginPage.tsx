import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '@/shared/types/api';
import { authApi } from '../../api/authApi';

export function StaffLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/staff/checkin';

  const { data: existingStaff } = useQuery({
    queryKey: ['staff-me'],
    queryFn: authApi.me,
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: () => authApi.login({ username: username.trim(), password }),
    onSuccess: (user) => {
      queryClient.setQueryData(['staff-me'], user);
      navigate(from, { replace: true });
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to sign in right now. Please try again.');
      }
    },
  });

  if (existingStaff) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMessage('Enter both username and password.');
      return;
    }
    setErrorMessage(null);
    loginMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#16243D] shadow-2xs transition hover:border-[#BAE0FF] hover:bg-[#F8FBFF] hover:text-[#0088EE]"
        >
          <ArrowLeft className="h-4 w-4 text-[#0088EE]" />
          <span>Back to Public Events</span>
        </Link>
      </div>

      <div className="ct-card mx-auto w-full max-w-md p-5 sm:p-8">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EBF6FF] text-[#0088EE]">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#16243D]">
              Staff Portal Sign In
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
              Sign in with your Organizer or Door Staff account to manage events and scan tickets.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-900 sm:text-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label htmlFor="staffUsername" className="block text-sm font-semibold text-[#16243D]">
              Username <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="staffUsername"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                disabled={loginMutation.isPending}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-3.5 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="staffPassword" className="block text-sm font-semibold text-[#16243D]">
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="staffPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                disabled={loginMutation.isPending}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-11 text-sm text-[#16243D] placeholder:text-slate-400 transition focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15 disabled:bg-slate-100 disabled:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-200/70 hover:text-[#16243D]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="mt-2 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0088EE] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#0070C9] active:bg-[#005BA6] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {loginMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>Sign In to Workspace</span>
              </>
            )}
          </button>
        </form>

       
      </div>
    </div>
  );
}