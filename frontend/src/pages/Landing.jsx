import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  Home,
  Lock,
  Receipt,
  Scale,
  Zap,
} from "lucide-react";
import Logo from "../components/Logo";

const YEAR = new Date().getFullYear();

const SPACES = [
  {
    key: "Home",
    title: "Home",
    tag: "Family Bills",
    desc: "Siblings, parents, and utility meters—kept calm and fair.",
    cta: "Open Home",
    Icon: Home,
    iconClass: "is-home",
    hoverClass: "hover-gold",
  },
  {
    key: "Hostel",
    title: "Hostel",
    tag: "Roommates",
    desc: "Roommates, water tankers, and mess—zero end-of-month arguments.",
    cta: "Open Hostel",
    Icon: BedDouble,
    iconClass: "is-hostel",
    hoverClass: "hover-gold",
  },
  {
    key: "Apartment",
    title: "Apartment",
    tag: "Shared Flat",
    desc: "Building dues, pumps, and repairs—tracked in plain sight.",
    cta: "Open Apartment",
    Icon: Building2,
    iconClass: "is-apartment",
    hoverClass: "hover-forest",
  },
  {
    key: "Office",
    title: "Shared Office",
    tag: "Team Space",
    desc: "Power, Wi-Fi, and pantry—cleanly accounted every month.",
    cta: "Open Office",
    Icon: Briefcase,
    iconClass: "is-office",
    hoverClass: "hover-gold",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Log utilities once",
    desc: "Add electricity, gas, water, and shared costs with payer tags.",
    Icon: Receipt,
  },
  {
    step: "02",
    title: "Lock finalized months",
    desc: "Freeze closed ledgers so past figures never shift unexpectedly.",
    Icon: Lock,
  },
  {
    step: "03",
    title: "Settle in fewer transfers",
    desc: "Net balances automatically into the shortest payout plan.",
    Icon: Scale,
  },
];

const SETTLEMENT_LINES = [
  "Ali paid PKR 10,000 (+PKR 5,400)",
  "Ahmed paid PKR 4,400 (-PKR 200) -> owes Ali PKR 200",
  "Bilal paid PKR 2,000 (-PKR 2,600) -> owes Ali PKR 2,600",
  "Usman paid PKR 2,000 (-PKR 2,600) -> owes Ali PKR 2,600",
];

function readTokenFlag() {
  try {
    return Boolean(localStorage.getItem("sg_token"));
  } catch {
    return false;
  }
}

function Room12PreviewCard() {
  const [settled, setSettled] = useState(false);

  return (
    <div className="relative group">
      <div aria-hidden="true" className="sg-preview-glow" />

      <div className="sg-preview-card relative rounded-2xl p-5 sm:p-6 space-y-4 transition duration-300">
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#e6e2d8]">
          <div>
            <h2 className="font-serif text-[19px] font-semibold tracking-tight">
              Room 12 · Hostel
            </h2>
            <p className="text-[11px] text-slate-500">
              December Ledger · 4 Members
            </p>
          </div>
          <span className="sg-preview-pill inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-[#b5945b]" />
            Active Ledger
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="sg-preview-stat rounded-xl px-4 py-3 transition">
            <div className="text-[11px] font-medium text-slate-500">
              Total Expenses
            </div>
            <div className="text-xl font-extrabold mt-0.5 tabular-nums">
              PKR 18,400
            </div>
          </div>

          <div className="sg-preview-stat rounded-xl px-4 py-3 transition">
            <div className="text-[11px] font-medium text-slate-500">
              Per-Head Share (4)
            </div>
            <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-xl font-extrabold">PKR 4,600</span>
              <span className="text-xs font-medium text-slate-500">/ head</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-rose-50/80 border border-rose-200/80 px-3.5 py-2.5 text-xs font-semibold text-rose-900 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-[#b5945b] shrink-0" />
          <span className="tabular-nums">
            Electricity: +32% vs last month (PKR 9,000)
          </span>
        </div>

        <div className="sg-preview-engine rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">Smart Settlement Engine</span>
            <span className="text-[11px] font-semibold tracking-wide text-[#9a783d]">
              Min Transfers
            </span>
          </div>

          <div className="space-y-1.5 text-xs text-slate-700 tabular-nums">
            {SETTLEMENT_LINES.map((line) => (
              <div
                key={line}
                className="sg-preview-line rounded-lg px-2.5 py-1.5 transition leading-relaxed"
              >
                {line}
              </div>
            ))}
          </div>

          <div className="sg-preview-settle rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-bold tabular-nums">
              Usman -&gt; Ali: PKR 2,600
            </span>
            <button
              type="button"
              onClick={() => setSettled((prev) => !prev)}
              className={`sg-preview-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition shrink-0 ${
                settled ? "is-settled" : ""
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              {settled ? "Settled" : "Mark Settled"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(() => readTokenFlag());

  useEffect(() => {
    const syncAuth = () => setIsAuthenticated(readTokenFlag());
    window.addEventListener("storage", syncAuth);
    window.addEventListener("sg:unauthorized", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("sg:unauthorized", syncAuth);
    };
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("sg_token");
      localStorage.removeItem("sg_user");
    } catch {
      // ignore storage errors
    }
    setIsAuthenticated(false);
    navigate("/auth?mode=login&next=/dashboard", { replace: true });
  };

  const handleSpaceClick = (spaceKey) => {
    const target = `/spaces?type=${encodeURIComponent(spaceKey)}`;
    if (isAuthenticated) {
      navigate(target);
    } else {
      navigate(
        `/auth?mode=signup&next=${encodeURIComponent("/spaces")}&type=${encodeURIComponent(
          spaceKey
        )}`
      );
    }
  };

  return (
    <div className="sg-page min-h-screen flex flex-col">
      <header className="sg-landing-header sticky top-0 z-30 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            aria-label="SettleGrid Home"
            className="inline-flex items-center cursor-pointer transition hover:opacity-90"
          >
            <Logo className="h-9" variant="light" />
          </button>

          <button
            type="button"
            onClick={
              isAuthenticated
                ? handleLogout
                : () => navigate("/auth?mode=login&next=/dashboard")
            }
            className="sg-landing-login px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition"
          >
            {isAuthenticated ? "Log Out" : "Log In"}
          </button>
        </div>
      </header>

      <section className="sg-page-header border-b bg-[#f7f5ef]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8d6b32]">
              <span className="h-px w-6 bg-[#b5945b]" />
              <span className="h-2 w-2 rounded-full bg-[#b5945b]" />
              Shared Utility Ledger
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
              SPLIT BILLS CLEANLY.{" "}
              <span className="font-serif italic font-semibold text-[#14533e]">
                Settle with{" "}
                <span className="text-[#a88446]">fewer transfers.</span>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Track electricity, gas, water, and shared expenses for homes,
              hostels, apartments, and offices. Spot bill spikes early, lock
              finalized months, and compute the cleanest settlement plan
              automatically.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() =>
                  navigate(
                    isAuthenticated
                      ? "/dashboard"
                      : "/auth?mode=signup&next=/dashboard"
                  )
                }
                className="sg-btn sg-btn-forest group inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold transition cursor-pointer"
              >
                {isAuthenticated ? "Open Dashboard" : "Start Free"}
                <ArrowUpRight className="w-4 h-4 text-[#d8bc88] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>

              <a
                href="#spaces"
                className="sg-landing-explore inline-flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold transition"
              >
                <Compass className="w-4 h-4 text-[#a88446]" />
                Explore Spaces
              </a>
            </div>

            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-2 text-xs sm:text-sm font-medium text-slate-700">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0c3b2e] shrink-0" />
                6-digit OTP email verification
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#b5945b] shrink-0" />
                Minimum-transfer settlement engine
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0c3b2e] shrink-0" />
                Spike alerts &amp; CSV ledger export
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Room12PreviewCard />
          </div>
        </div>
      </section>

      <section className="sg-workflow-strip border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid md:grid-cols-3 gap-4">
          {WORKFLOW_STEPS.map(({ step, title, desc, Icon }) => (
            <div
              key={step}
              className="sg-step-card group rounded-xl p-4 transition flex items-start gap-3.5"
            >
              <span className="sg-step-icon h-9 w-9 rounded-lg grid place-items-center shrink-0 transition">
                <Icon className="w-4 h-4" />
              </span>
              <div className="space-y-0.5">
                <div className="text-[11px] font-bold tracking-wider uppercase text-[#8d6b32]">
                  Step {step} · {title}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="spaces" className="sg-spaces-section flex-1">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8d6b32]">
                Spaces
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold">
                Four roofs,{" "}
                <span className="sg-serif-gold font-semibold">
                  one rulebook.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Select your space type to auto-load tailored default utility
                categories after sign-in.
              </p>
            </div>
            <span className="sg-pill-summary text-xs font-semibold text-[#8d6b32] px-3 py-1 rounded-full self-start sm:self-auto">
              PKR Ready · Monthly Lock
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SPACES.map(
              ({ key, title, tag, desc, cta, Icon, iconClass, hoverClass }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSpaceClick(key)}
                  className={`sg-space-card ${hoverClass} group text-left rounded-2xl p-5 flex flex-col justify-between gap-5 cursor-pointer transition duration-200`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`sg-space-icon ${iconClass} h-10 w-10 rounded-xl border grid place-items-center transition`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="sg-space-tag px-2.5 py-1 rounded-full text-[11px] font-semibold transition">
                        {tag}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-serif text-lg font-semibold">
                        {title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {desc}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold group-hover:text-[#9a783d] transition">
                    {cta}{" "}
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      <footer className="sg-landing-footer border-t">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8 space-y-10">
          <div className="grid gap-8 md:grid-cols-12 items-start">
            <div className="md:col-span-6 space-y-3">
              <Logo className="h-8" variant="dark" />
              <p className="text-xs sm:text-sm text-[#d4dfd9]/80 max-w-md leading-relaxed">
                Calm, auditable utility ledgers for shared living and work.
                Lock finalized cycles, detect spikes early, and settle balances
                with the fewest transfers.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs">
              <div className="font-bold uppercase tracking-wider text-[#d8bc88]">
                Spaces
              </div>
              <div className="flex flex-col items-start gap-2 text-[#ebe7dc]/85">
                <a href="#spaces" className="hover:text-white transition">
                  Home, Hostel &amp; Office
                </a>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      isAuthenticated
                        ? "/dashboard"
                        : "/auth?mode=login&next=/dashboard"
                    )
                  }
                  className="hover:text-white transition cursor-pointer"
                >
                  Workspace Dashboard
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs">
              <div className="font-bold uppercase tracking-wider text-[#d8bc88]">
                Account
              </div>
              <div className="flex flex-col items-start gap-2 text-[#ebe7dc]/85">
                <button
                  type="button"
                  onClick={() => navigate("/auth?mode=login&next=/dashboard")}
                  className="hover:text-white transition cursor-pointer"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/auth?mode=signup&next=/dashboard")}
                  className="hover:text-white transition cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-[#1e5746] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#d4dfd9]/75">
            <span>© {YEAR} SettleGrid · Built with MERN</span>
            <span className="inline-flex items-center gap-1 text-[#d8bc88]">
              6-digit OTP verification · Terms &amp; Privacy
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}