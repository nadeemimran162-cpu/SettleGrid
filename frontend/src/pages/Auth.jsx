import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RotateCw,
  ShieldCheck,
  User,
} from "lucide-react";
import Logo from "../components/Logo";

const RAW_API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");
const API_BASE = RAW_API_BASE.replace(/\/api(?:\/auth)?$/i, "");
const OTP_RESEND_SECONDS = 120;
const VALID_MODES = new Set(["login", "signup", "forgot"]);

const COPY_BY_MODE = {
  login: {
    badge: "Account Sign In",
    headline: "Sign in with your",
    accent: "verified account.",
    subtitle:
      "Access your private session using your registered email and password.",
    bullets: [
      "Token-based sign in with show/hide password toggle",
      "One-click Forgot Password recovery via email code",
      "Clean sign-out and session protection across tabs",
    ],
    footer: "SettleGrid · Secure Sign-In & Session Access",
  },
  signup: {
    badge: "Email Verification",
    headline: "Verify your email with a",
    accent: "6-digit OTP.",
    subtitle:
      "Create your account first, then confirm the one-time code sent to your inbox.",
    bullets: [
      "6-digit OTP boxes with paste and keyboard navigation",
      "120-second countdown with on-demand resend OTP",
      "6+ character password validation before activation",
    ],
    footer: "SettleGrid · OTP Account Verification",
  },
  forgot: {
    badge: "Password Recovery",
    headline: "Reset your password in",
    accent: "two quick steps.",
    subtitle:
      "Request a 6-digit recovery code by email and set a new password right here.",
    bullets: [
      "Send a one-time reset code to your email address",
      "Verify the 6-digit OTP before the timer expires",
      "Update password and return straight to Sign In",
    ],
    footer: "SettleGrid · OTP Password Reset",
  },
};

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function buildApiUrl(path) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const normalizedPath = cleanPath.startsWith("/api/")
    ? cleanPath
    : `/api${cleanPath}`;
  return `${API_BASE}${normalizedPath}`;
}

function sanitizeNextPath(rawPath) {
  if (typeof rawPath === "string" && rawPath.startsWith("/") && !rawPath.startsWith("//")) {
    return rawPath;
  }
  return "/dashboard";
}

async function postJson(path, payload) {
  const url = buildApiUrl(path);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const rawText = await res.text();
  let data = null;

  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    const err = new Error(
      `Server returned HTML instead of JSON from ${url} (HTTP ${res.status}). Check backend route or VITE_API_URL.`
    );
    err.status = res.status;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(
      data?.message || data?.error || `Request failed (HTTP ${res.status}).`
    );
    err.status = res.status;
    throw err;
  }

  return data;
}

async function postWithFallback(paths, payload) {
  let lastError = null;
  for (let i = 0; i < paths.length; i += 1) {
    try {
      return await postJson(paths[i], payload);
    } catch (err) {
      lastError = err;
      const isNotFound =
        err?.status === 404 || String(err?.message || "").includes("HTTP 404");
      if (!isNotFound || i === paths.length - 1) throw err;
    }
  }
  throw lastError;
}

function OtpTimer({ secondsLeft }) {
  const active = secondsLeft > 0;
  return (
    <span
      className={`text-sm font-extrabold tracking-tight tabular-nums ${
        active ? "text-[#0c3b2e]" : "text-rose-600"
      }`}
    >
      {active ? formatTimer(secondsLeft) : "OTP expired"}
    </span>
  );
}

function OtpBoxes({ value, onChange, length = 6, autoFocus = false }) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] || "");

  const focusAt = (idx) => {
    const clamped = Math.max(0, Math.min(length - 1, idx));
    inputsRef.current[clamped]?.focus();
  };

  const handleChange = (idx, e) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) {
      const next = [...digits];
      next[idx] = "";
      onChange(next.join(""));
      return;
    }

    if (raw.length > 1) {
      const pasted = raw.slice(0, length).split("");
      const next = Array.from({ length }, (_, i) => pasted[i] || digits[i] || "");
      onChange(next.join(""));
      focusAt(Math.min(length - 1, pasted.length));
      return;
    }

    const next = [...digits];
    next[idx] = raw;
    onChange(next.join(""));
    if (idx < length - 1) focusAt(idx + 1);
  };

  const handleKeyDown = (idx, e) => {
    const next = [...digits];
    if (e.key === "Backspace") {
      if (digits[idx]) {
        next[idx] = "";
        onChange(next.join(""));
      } else if (idx > 0) {
        next[idx - 1] = "";
        onChange(next.join(""));
        focusAt(idx - 1);
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      focusAt(idx - 1);
    } else if (e.key === "ArrowRight" && idx < length - 1) {
      e.preventDefault();
      focusAt(idx + 1);
    }
  };

  const handlePaste = (e) => {
    const text = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!text) return;
    e.preventDefault();
    const next = Array.from({ length }, (_, idx) => text[idx] || "");
    onChange(next.join(""));
    focusAt(Math.min(length - 1, text.length));
  };

  return (
    <div className="grid grid-cols-6 gap-2 sm:gap-2.5" onPaste={handlePaste}>
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && idx === 0}
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(idx, e)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-label={`Digit ${idx + 1}`}
          className={`sg-otp-box h-12 sm:h-13 w-full text-center text-lg sm:text-xl font-extrabold rounded-xl border transition focus:outline-none ${
            digit ? "is-filled" : ""
          }`}
        />
      ))}
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  minLength,
  show,
  onToggleShow,
  withIcon = false,
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold">{label}</span>
      <div className="relative">
        {withIcon && (
          <Lock className="w-4 h-4 text-[#8d6b32] absolute left-3.5 top-3" />
        )}
        <input
          type={show ? "text" : "password"}
          required
          minLength={minLength}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`sg-input w-full ${
            withIcon ? "pl-10" : "px-3.5"
          } pr-11 py-2.5 rounded-xl text-sm outline-none transition`}
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={show ? "Hide password" : "Show password"}
          className="text-slate-500 hover:text-[#0c3b2e] absolute right-3 top-2.5 cursor-pointer"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </label>
  );
}

function EmailField({ value, onChange }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold">Email</span>
      <div className="relative">
        <Mail className="w-4 h-4 text-[#8d6b32] absolute left-3.5 top-3" />
        <input
          type="email"
          required
          value={value}
          onChange={onChange}
          placeholder="you@example.com"
          className="sg-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm outline-none transition"
        />
      </div>
    </label>
  );
}

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawMode = searchParams.get("mode") || "login";
  const initialMode = VALID_MODES.has(rawMode) ? rawMode : "login";
  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const spaceType = searchParams.get("type") || "";

  const [mode, setMode] = useState(initialMode);
  const [signupStep, setSignupStep] = useState("form"); // "form" | "otp"
  const [resetStep, setResetStep] = useState("request"); // "request" | "confirm"

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resending, setResending] = useState(false);

  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const isOtpScreenActive =
    (mode === "signup" && signupStep === "otp") ||
    (mode === "forgot" && resetStep === "confirm");

  useEffect(() => {
    const paramMode = searchParams.get("mode") || "login";
    if (VALID_MODES.has(paramMode) && paramMode !== mode) {
      setMode(paramMode);
      setSignupStep("form");
      setResetStep("request");
      setOtp("");
      setError("");
      setNotice("");
    }
  }, [searchParams, mode]);

  useEffect(() => {
    if (!isOtpScreenActive || secondsLeft <= 0) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOtpScreenActive, secondsLeft]);

  const panelCopy = useMemo(() => COPY_BY_MODE[mode] || COPY_BY_MODE.login, [mode]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setSignupStep("form");
    setResetStep("request");
    setShowPassword(false);
    setShowNewPassword(false);
    setSecondsLeft(0);
    setOtp("");
    setError("");
    setNotice("");
    const params = new URLSearchParams(searchParams);
    params.set("mode", nextMode);
    setSearchParams(params, { replace: true });
  };

  const finishAuth = (token, user) => {
    try {
      localStorage.setItem("sg_token", token);
      if (user) {
        localStorage.setItem("sg_user", JSON.stringify(user));
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    if (spaceType && nextPath === "/spaces") {
      navigate(`/spaces?type=${encodeURIComponent(spaceType)}`, { replace: true });
      return;
    }
    navigate(nextPath, { replace: true });
  };

  const runAuthAction = async (action, successHandler) => {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const result = await action();
      successHandler?.(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    runAuthAction(
      () =>
        postWithFallback(["/api/auth/login", "/api/auth/signin"], {
          email: cleanEmail,
          password,
        }),
      (data) => {
        if (!data?.token) {
          throw new Error("Login succeeded but no token was returned.");
        }
        finishAuth(data.token, data.user);
      }
    );
  };

  const handleSignupRequest = (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    runAuthAction(
      () =>
        postWithFallback(
          ["/api/auth/register", "/api/auth/signup", "/api/auth/send-otp"],
          { name: cleanName, email: cleanEmail, password }
        ),
      () => {
        setEmail(cleanEmail);
        setName(cleanName);
        setOtp("");
        setSignupStep("otp");
        setSecondsLeft(OTP_RESEND_SECONDS);
        setNotice("We sent a 6-digit verification code to your email.");
      }
    );
  };

  const handleResendOtp = async () => {
    if (secondsLeft > 0 || resending) return;
    setError("");
    setNotice("");
    setResending(true);
    const cleanEmail = email.trim().toLowerCase();
    try {
      const paths =
        mode === "forgot"
          ? ["/api/auth/forgot-password", "/api/auth/request-reset"]
          : [
              "/api/auth/resend-otp",
              "/api/auth/send-otp",
              "/api/auth/register",
              "/api/auth/signup",
            ];
      const payload =
        mode === "forgot"
          ? { email: cleanEmail }
          : { name: name.trim(), email: cleanEmail, password };
      await postWithFallback(paths, payload);
      setOtp("");
      setSecondsLeft(OTP_RESEND_SECONDS);
      setNotice("A fresh 6-digit code has been sent to your email.");
    } catch (err) {
      setError(err.message);
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (otp.trim().length < 6) {
      return setError("Please enter all 6 digits of your verification code.");
    }
    const cleanEmail = email.trim().toLowerCase();
    runAuthAction(
      () =>
        postWithFallback(
          [
            "/api/auth/verify-otp",
            "/api/auth/verify-email",
            "/api/auth/confirm-otp",
          ],
          { email: cleanEmail, otp: otp.trim() }
        ),
      (data) => {
        if (data?.token) {
          finishAuth(data.token, data.user);
        } else {
          switchMode("login");
          setNotice("Email verified. Sign in to open your workspace.");
        }
      }
    );
  };

  const handleForgotRequest = (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    runAuthAction(
      () =>
        postWithFallback(["/api/auth/forgot-password", "/api/auth/request-reset"], {
          email: cleanEmail,
        }),
      () => {
        setEmail(cleanEmail);
        setOtp("");
        setResetStep("confirm");
        setSecondsLeft(OTP_RESEND_SECONDS);
        setNotice("Check your inbox for the reset code.");
      }
    );
  };

  const handleResetConfirm = (e) => {
    e.preventDefault();
    if (otp.trim().length < 6) {
      return setError("Please enter all 6 digits of your reset code.");
    }
    const cleanEmail = email.trim().toLowerCase();
    runAuthAction(
      () =>
        postWithFallback(["/api/auth/reset-password", "/api/auth/confirm-reset"], {
          email: cleanEmail,
          otp: otp.trim(),
          newPassword,
        }),
      () => {
        switchMode("login");
        setNotice("Password updated. Sign in with your new password.");
      }
    );
  };

  return (
    <div className="sg-page min-h-screen grid lg:grid-cols-2">
      {/* Left Brand / Auth Info Panel */}
      <aside className="sg-auth-aside p-8 sm:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r">
        <div className="space-y-8 max-w-lg">
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center cursor-pointer transition hover:opacity-90"
            >
              <Logo className="h-10" variant="dark" />
            </button>

            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#d8bc88] hover:text-white cursor-pointer transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Overview
            </button>
          </div>

          <div className="space-y-4">
            <span className="sg-auth-badge inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.14em]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#d8bc88]" />
              {panelCopy.badge}
            </span>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              {panelCopy.headline}{" "}
              <span className="font-serif italic font-semibold text-[#d8bc88]">
                {panelCopy.accent}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#d4dfd9]/85 leading-relaxed">
              {panelCopy.subtitle}
            </p>
          </div>

          <ul className="space-y-3 text-sm text-[#ebe7dc]/95">
            {panelCopy.bullets.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#d8bc88] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-10 text-xs text-[#d8bc88]/85">
          {panelCopy.footer}
        </div>
      </aside>

      {/* Right Auth Form */}
      <main className="sg-page flex items-center justify-center p-6 sm:p-10">
        <div className="sg-auth-card w-full max-w-md rounded-2xl p-7 sm:p-8">
          {mode !== "forgot" && (
            <div className="sg-auth-tabs grid grid-cols-2 p-1 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`sg-auth-tab py-2 rounded-lg text-sm font-bold cursor-pointer transition ${
                  mode === "login" ? "is-active" : ""
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`sg-auth-tab py-2 rounded-lg text-sm font-bold cursor-pointer transition ${
                  mode === "signup" ? "is-active" : ""
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {notice && (
            <div className="sg-auth-notice mb-4 px-3.5 py-2.5 rounded-xl text-xs font-medium">
              {notice}
            </div>
          )}

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800 break-words">
              {error}
            </div>
          )}

          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Welcome{" "}
                  <span className="sg-serif-gold font-semibold">back</span>
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Sign in to access your active spaces and balances.
                </p>
              </div>

              <EmailField
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <PasswordField
                label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                show={showPassword}
                onToggleShow={() => setShowPassword((prev) => !prev)}
                withIcon
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                  className="text-xs font-semibold text-[#8d6b32] hover:text-[#0c3b2e] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sg-btn sg-btn-forest w-full py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer transition"
              >
                {loading ? "Signing in..." : "Log In"}
              </button>
            </form>
          )}

          {mode === "signup" && signupStep === "form" && (
            <form onSubmit={handleSignupRequest} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Create{" "}
                  <span className="sg-serif-gold font-semibold">account</span>
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {spaceType
                    ? `We'll keep ${spaceType} ready after verification.`
                    : "Set up your account to start tracking shared utilities."}
                </p>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold">Full Name</span>
                <div className="relative">
                  <User className="w-4 h-4 text-[#8d6b32] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Muhammad Nadeem"
                    className="sg-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm outline-none transition"
                  />
                </div>
              </label>

              <EmailField
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <PasswordField
                label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                show={showPassword}
                onToggleShow={() => setShowPassword((prev) => !prev)}
                withIcon
              />

              <button
                type="submit"
                disabled={loading}
                className="sg-btn sg-btn-forest w-full py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer transition"
              >
                {loading ? "Sending code..." : "Send Verification Code"}
              </button>
            </form>
          )}

          {mode === "signup" && signupStep === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold">
                  Verify{" "}
                  <span className="sg-serif-gold font-semibold">email</span>
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enter the 6-digit code sent to{" "}
                  <span className="font-semibold text-[#0c3b2e]">{email}</span>.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">6-Digit Code</span>
                  <OtpTimer secondsLeft={secondsLeft} />
                </div>
                <OtpBoxes value={otp} onChange={setOtp} length={6} autoFocus />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sg-btn sg-btn-forest w-full py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer transition"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </button>

              <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setSignupStep("form");
                    setSecondsLeft(0);
                  }}
                  className="font-medium text-slate-500 hover:text-[#0c3b2e] cursor-pointer"
                >
                  Change email
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={secondsLeft > 0 || resending}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#8d6b32] underline underline-offset-4 hover:text-[#0c3b2e] disabled:no-underline disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RotateCw
                    className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                  />
                  {resending ? "Sending..." : "Send new OTP"}
                </button>
              </div>
            </form>
          )}

          {mode === "forgot" && resetStep === "request" && (
            <form onSubmit={handleForgotRequest} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Reset{" "}
                  <span className="sg-serif-gold font-semibold">password</span>
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your account email to receive a recovery code.
                </p>
              </div>

              <EmailField
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <button
                type="submit"
                disabled={loading}
                className="sg-btn sg-btn-forest w-full py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer transition"
              >
                {loading ? "Sending..." : "Send Reset Code"}
              </button>

              <button
                type="button"
                onClick={() => switchMode("login")}
                className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-[#0c3b2e] cursor-pointer"
              >
                Back to Log In
              </button>
            </form>
          )}

          {mode === "forgot" && resetStep === "confirm" && (
            <form onSubmit={handleResetConfirm} className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold">
                  Set new{" "}
                  <span className="sg-serif-gold font-semibold">password</span>
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enter the code sent to{" "}
                  <span className="font-semibold text-[#0c3b2e]">{email}</span>.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Reset Code</span>
                  <OtpTimer secondsLeft={secondsLeft} />
                </div>
                <OtpBoxes value={otp} onChange={setOtp} length={6} autoFocus />
              </div>

              <PasswordField
                label="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                show={showNewPassword}
                onToggleShow={() => setShowNewPassword((prev) => !prev)}
              />

              <button
                type="submit"
                disabled={loading}
                className="sg-btn sg-btn-forest w-full py-2.5 rounded-xl text-sm font-bold disabled:opacity-60 cursor-pointer transition"
              >
                {loading ? "Updating..." : "Update Password"}
              </button>

              <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setResetStep("request");
                    setSecondsLeft(0);
                  }}
                  className="font-medium text-slate-500 hover:text-[#0c3b2e] cursor-pointer"
                >
                  Change email
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={secondsLeft > 0 || resending}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#8d6b32] underline underline-offset-4 hover:text-[#0c3b2e] disabled:no-underline disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RotateCw
                    className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
                  />
                  {resending ? "Sending..." : "Send new OTP"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}