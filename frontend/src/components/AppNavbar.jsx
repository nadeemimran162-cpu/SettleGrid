import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  LayoutDashboard,
  History,
  FolderKanban,
  Scale,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import Logo from "./Logo";

const NAV_ITEMS = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "History", path: "/history", icon: History },
  { label: "Spaces", path: "/spaces", icon: FolderKanban },
  { label: "Settlements", path: "/settlements", icon: Scale },
];

function readToken() {
  try {
    return Boolean(localStorage.getItem("sg_token"));
  } catch {
    return false;
  }
}

function NavIcon({ Icon, active, className = "" }) {
  return (
    <Icon
      className={`w-4 h-4 shrink-0 ${
        active ? "text-[#a88446]" : "text-[#d8bc88]/80"
      } ${className}`}
    />
  );
}

export default function AppNavbar({ onLogout }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => readToken());

  useEffect(() => {
    setIsLoggedIn(readToken());
  }, [pathname]);

  useEffect(() => {
    const syncAuth = () => setIsLoggedIn(readToken());
    window.addEventListener("storage", syncAuth);
    window.addEventListener("sg:unauthorized", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("sg:unauthorized", syncAuth);
    };
  }, []);

  const go = (path) => {
    setMenuOpen(false);
    navigate(path);
  };

  const handleLogout = () => {
    setMenuOpen(false);
    if (typeof onLogout === "function") return onLogout();
    try {
      localStorage.removeItem("sg_token");
      localStorage.removeItem("sg_user");
    } catch {
      // Ignore storage errors in restricted contexts
    }
    setIsLoggedIn(false);
    navigate("/auth?mode=login", { replace: true });
  };

  const renderAuthButton = (mobile = false) => {
    const base = mobile ? "w-full justify-center py-2.5" : "px-3.5 py-2";
    if (isLoggedIn) {
      return (
        <button
          type="button"
          onClick={handleLogout}
          className={`sg-nav-ghost inline-flex items-center gap-1.5 rounded-xl text-sm font-semibold cursor-pointer transition ${base}`}
        >
          <LogOut className="w-4 h-4 text-[#d8bc88]" /> Log Out
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => go("/auth?mode=login")}
        className={`sg-nav-cta rounded-xl text-sm font-bold cursor-pointer transition ${base}`}
      >
        Sign In
      </button>
    );
  };

  return (
    <header className="sg-navbar sticky top-0 z-40 text-[#f7f5ef]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => go("/")}
            aria-label="Back to Home"
            title="Back to Home"
            className="sg-nav-back inline-flex h-8 w-8 items-center justify-center rounded-full cursor-pointer transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#d8bc88]" />
          </button>

          <button
            type="button"
            onClick={() => go("/")}
            className="flex items-center cursor-pointer shrink-0 transition hover:opacity-90"
          >
            <Logo className="h-8 sm:h-9" variant="dark" />
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ label, path, icon: Icon }) => {
            const active = pathname === path || pathname.startsWith(`${path}/`);
            return (
              <button
                key={path}
                type="button"
                onClick={() => go(path)}
                className={`sg-nav-link inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm whitespace-nowrap cursor-pointer transition ${
                  active ? "is-active font-semibold" : "font-medium"
                }`}
              >
                <NavIcon Icon={Icon} active={active} />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          {renderAuthButton(false)}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="sg-nav-ghost md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl cursor-pointer shrink-0"
        >
          {menuOpen ? (
            <X className="w-5 h-5 text-[#d8bc88]" />
          ) : (
            <Menu className="w-5 h-5 text-[#d8bc88]" />
          )}
        </button>
      </div>

      {menuOpen && (
        <div className="sg-nav-drawer md:hidden px-3 py-3 space-y-2">
          <nav className="grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ label, path, icon: Icon }) => {
              const active = pathname === path || pathname.startsWith(`${path}/`);
              return (
                <button
                  key={path}
                  type="button"
                  onClick={() => go(path)}
                  className={`sg-nav-mobile-link inline-flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm cursor-pointer transition ${
                    active ? "is-active font-semibold" : "font-medium"
                  }`}
                >
                  <NavIcon Icon={Icon} active={active} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-2 border-t border-[#1c5242]">
            {renderAuthButton(true)}
          </div>
        </div>
      )}
    </header>
  );
}