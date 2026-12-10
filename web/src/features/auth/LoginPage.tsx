/**
 * LoginPage — Editorial Light Architectural Sign-In Experience
 *
 * Strictly adheres to Midnight Navy (#0B1B2B), Deep Navy (#132d45),
 * Primary Blue (#2196F3), Secondary Blue (#1565C0), Telemetry (#38bdf8),
 * alabaster light canvas (#F8FAFC), and crisp white cards (#FFFFFF).
 */

import { useEffect, useRef, useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import gsap from 'gsap';
import { useAuth } from '@/features/auth/AuthContext';
import { RentHubLogo } from '@/components/common/RentHubLogo';
import { FormInput, SpotlightCard } from '@/components/ui';
import {
  ActionPill,
  KineticText,
  LottieStatusBadge,
  TechStackRibbon,
  WatermelonShowcase,
  WebGLDaylightMesh,
} from '@/components/creative';
import { ShieldCheck, Buildings, Scales } from '@phosphor-icons/react';
import { Lock, Mail, CheckCircle2, AlertCircle, X, Compass } from 'lucide-react';

const ARCHITECTURAL_PILLARS = [
  {
    icon: Buildings,
    code: '01 / INVENTORY',
    title: 'Multi-Unit Spatial Index',
    description: 'PostGIS radius search & unit-level vacancy ledger across Nepal neighborhoods.',
  },
  {
    icon: Scales,
    code: '02 / COVENANT',
    title: 'Muluki Civil Code § 379',
    description: 'Mandatory drawn or PNG signatures sealed cleanly under ETA 2063.',
  },
  {
    icon: ShieldCheck,
    code: '03 / IDENTITY',
    title: 'Document KYC Desk',
    description: 'Citizenship, police clearance & property Lalpurja deeds audited by admins.',
  },
] as const;

export function LoginPage() {
  const {
    signInWithGoogle,
    signInWithCredentials,
    signInWithAdminCredentials,
    error,
    clearError,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const reduceMotion = useReducedMotion();
  const pillarsRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (reduceMotion || !pillarsRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.editorial-pillar', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, pillarsRef);

    return () => ctx.revert();
  }, [reduceMotion]);

  const handleCredentialsSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email || !password) return;

    clearError();
    setIsLoading(true);
    try {
      if (email.toLowerCase() === 'admin@gmail.com') {
        await signInWithAdminCredentials(email, password);
      } else {
        await signInWithCredentials(email, 'tenant');
      }
    } catch {
      // Error surfaced via AuthContext
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      clearError();
      setIsLoading(true);
      try {
        await signInWithGoogle({ accessToken: tokenResponse.access_token });
      } catch {
        // Error surfaced via AuthContext
      } finally {
        setIsLoading(false);
      }
    },
    onError: () => {
      // Google modal closed by user
    },
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0B1B2B]">
      {/* Asymmetric Split Editorial Hero */}
      <div className="relative overflow-hidden border-b border-slate-200">
        <WebGLDaylightMesh intensity={0.85} />

        {/* Architectural top navigation bar */}
        <header className="relative z-10 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-3.5 sm:px-8 lg:px-12">
            <div className="flex items-center gap-4">
              <RentHubLogo variant="original" size="md" />
              <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" aria-hidden="true" />
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 sm:inline-block">
                Nepal Tenancy Infrastructure
              </span>
            </div>

            <div className="flex items-center gap-3">
              <LottieStatusBadge label="Kathmandu Valley Live" />
            </div>
          </div>
        </header>

        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-10 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.18fr)_minmax(420px,0.82fr)] lg:items-center lg:gap-12 lg:px-12 lg:py-12 xl:gap-16">
          {/* Left Editorial Showcase Column */}
          <div className="flex flex-col space-y-6">
            <div className="space-y-3.5">
              <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.14em] text-[#1565C0]">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Verified Residency &amp; Asset Ledger</span>
              </div>

              <KineticText
                as="h1"
                text="Architectural clarity for renting across Nepal."
                className="font-serif text-[2.25rem] font-semibold leading-[1.06] tracking-[-0.025em] text-[#0B1B2B] sm:text-[2.95rem] xl:text-[3.4rem]"
              />

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                RentHub unifies Kathmandu Valley spatial discovery, Lalpurja &amp; KYC identity audits,
                mandatory digital lease signatures under the Muluki Civil Code 2074, and transparent
                NPR rent ledgers inside a calm light workspace.
              </p>
            </div>

            {/* Full-Width Editorial Residence Visual */}
            <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
              <img
                src="/images/login-hero.jpg"
                alt="Daylight interior of a modern Kathmandu residence overlooking surrounding hills"
                className="aspect-[16/9] max-h-[340px] w-full object-cover"
                width={1400}
                height={788}
                decoding="async"
              />
              <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2.5">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#132d45]">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                  Sunlit Sanctuary · Kathmandu, Lalitpur &amp; Bhaktapur
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  Deed Audited · ETA 2063 Verified
                </span>
              </figcaption>
            </figure>

            {/* Structured Architectural Trust Pillars */}
            <ul ref={pillarsRef} className="grid gap-3 sm:grid-cols-3">
              {ARCHITECTURAL_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.code}
                    className="editorial-pillar rounded-xl border border-slate-200 bg-white/95 p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold tracking-wider text-[#1565C0]">
                        {item.code}
                      </span>
                      <Icon className="h-4 w-4 text-[#0B1B2B]" aria-hidden="true" />
                    </div>
                    <h2 className="mt-2 font-heading text-xs font-bold text-[#0B1B2B]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right Sign-In Column — Clean Light Portal */}
          <div className="flex flex-col justify-center">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpotlightCard className="p-6 sm:p-8 shadow-auth border-slate-200/90">
                <div className="mb-6 border-b border-slate-100 pb-5">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                    Workspace Access
                  </span>
                  <h2 className="mt-1.5 font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B]">
                    Sign in to RentHub
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Access your resident portal, landlord portfolio, or verification desk.
                  </p>
                </div>

                <AnimatePresence>
                  {error && (
                    <motion.div
                      role="alert"
                      initial={reduceMotion ? false : { opacity: 0, y: -6, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -6, height: 0 }}
                      className="mb-5 overflow-hidden rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
                    >
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-rose-900">Sign-in could not be completed</p>
                          <p className="mt-0.5 leading-relaxed text-rose-700">{error}</p>
                        </div>
                        <button
                          type="button"
                          onClick={clearError}
                          className="rounded-md p-1 text-rose-500 transition-colors hover:bg-rose-100 hover:text-rose-800"
                          aria-label="Dismiss sign-in error"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                  <FormInput
                    label="Email address"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    leftIcon={<Mail className="h-4 w-4" />}
                  />

                  <FormInput
                    label="Password"
                    isPassword
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    leftIcon={<Lock className="h-4 w-4" />}
                  />

                  <ActionPill
                    type="submit"
                    size="lg"
                    variant="navy"
                    disabled={isLoading}
                    className="w-full"
                  >
                    {isLoading ? 'Signing in…' : 'Enter RentHub Workspace'}
                  </ActionPill>
                </form>

                <div className="my-5 flex items-center gap-3" aria-hidden="true">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-slate-400">
                    or continue with
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <button
                  type="button"
                  onClick={() => handleGoogleLogin()}
                  disabled={isLoading}
                  className="btn-secondary w-full justify-center gap-3 py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span className="font-heading font-semibold text-[#0B1B2B]">Continue with Google</span>
                </button>

                <div className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-[11px] text-slate-500">
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>Sessions are encrypted with strict RBAC role verification. RentHub never requests bank PINs.</span>
                  </p>
                  <p>
                    Need assistance?{' '}
                    <a
                      href="mailto:support@renthub.com.np"
                      className="font-semibold text-[#1565C0] underline decoration-blue-300 underline-offset-2 hover:text-[#0B1B2B]"
                    >
                      Contact support
                    </a>
                  </p>
                </div>
              </SpotlightCard>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Below-the-Fold Interactive Studio Preview */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 lg:px-12">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
              Interactive Platform Preview
            </span>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0B1B2B] sm:text-3xl">
              Explore the RentHub workspace modules
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-slate-600">
            Select a module below to preview how RentHub connects spatial search, compulsory digital leases, and rent receipts.
          </p>
        </div>

        <WatermelonShowcase />
      </section>

      <TechStackRibbon />

      <footer className="bg-white py-5">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-slate-500 sm:px-8 lg:px-12">
          <span>&copy; {new Date().getFullYear()} RentHub Nepal · Regulated under Muluki Civil Code 2074</span>
          <span className="font-mono">Light Editorial Edition · ETA 2063 Compliant</span>
        </div>
      </footer>
    </div>
  );
}
