import { useEffect, useState } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { LogOut, Layers, ChevronDown } from "lucide-react";
import Logo from "./Logo";

function UserInitials({ name }) {
  const initials = (name || "SG")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <span
      title={name}
      className="sg-layout-avatar inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-2xs"
    >
      {initials}
    </span>
  );
}

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("sg_user") || "null");
  } catch {
    return null;
  }
}

export default function Layout({
  children,
  spaces = [],
  activeSpaceId = "",
  onSpaceChange,
}) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => readUser());

  useEffect(() => {
    const syncUser = () => setUser(readUser());
    window.addEventListener("storage", syncUser);
    window.addEventListener("sg:unauthorized", syncUser);
    return () => {
      window.removeEventListener("storage", syncUser);
      window.removeEventListener("sg:unauthorized", syncUser);
    };
  }, []);

  const handleLogout = () => {
    try {
      localStorage.removeItem("sg_token");
      localStorage.removeItem("sg_user");
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setUser(null);
    navigate("/auth?mode=login", { replace: true });
  };

  const tabClass = ({ isActive }) =>
    `sg-layout-tab whitespace-nowrap border-b-2 py-2.5 text-xs font-semibold transition sm:text-sm ${
      isActive ? "is-active" : ""
    }`;

  const selectedSpaceValue = activeSpaceId || spaces[0]?._id || "";

  return (
    <div className="sg-layout-shell flex min-h-screen flex-col">
      <header className="sg-layout-header sticky top-0 z-30 border-b">
        {/* Top Bar */}
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/dashboard" className="shrink-0">
              <Logo className="h-8" variant="light" />
            </Link>

            {spaces.length > 0 && (
              <div className="relative hidden items-center sm:flex">
                <Layers className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-emerald-600" />
                <select
                  aria-label="Active space"
                  value={selectedSpaceValue}
                  onChange={(e) => onSpaceChange?.(e.target.value)}
                  className="sg-layout-select cursor-pointer appearance-none rounded-lg border py-1.5 pl-8 pr-8 text-xs font-semibold transition focus:outline-none"
                >
                  {spaces.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} · {s.spaceType}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {user && (
              <div className="flex items-center gap-2">
                <span className="hidden text-xs font-medium text-slate-600 md:inline">
                  {user.name}
                </span>
                <UserInitials name={user.name} />
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="sg-layout-logout inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Log Out</span>
            </button>
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="sg-layout-subnav border-t">
          <nav
            aria-label="Primary sections"
            className="mx-auto flex max-w-6xl items-center gap-6 overflow-x-auto px-4 sm:px-6"
          >
            <NavLink to="/dashboard" className={tabClass}>
              Dashboard
            </NavLink>
            <NavLink to="/history" className={tabClass}>
              History
            </NavLink>
            <NavLink to="/spaces" className={tabClass}>
              Spaces
            </NavLink>
            <NavLink to="/settlements" className={tabClass}>
              Settlements
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="sg-layout-footer border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-[11px] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <Logo className="h-6" variant="light" />
            <span>·</span>
            <span>Built with MERN</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Terms &amp; Privacy</span>
            <span>© {new Date().getFullYear()} SettleGrid</span>
          </div>
        </div>
      </footer>
    </div>
  );
}