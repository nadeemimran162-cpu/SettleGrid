import React, { useMemo, useState } from "react";
import {
  Wallet,
  Users,
  Zap,
  Lock,
  Unlock,
  Calendar,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import AppNavbar from "../components/AppNavbar";
import AppFooter from "../components/AppFooter";

const STORAGE_KEY = "sg_spaces_ledger_v1";
const LOCKED_MONTHS_KEY = "sg_locked_months_v1";
const MONTH_KEY_RE = /^\d{4}-\d{2}$/;

const CATEGORY_COLORS = [
  "#0c3b2e",
  "#d97706",
  "#0f766e",
  "#2563eb",
  "#c2410c",
  "#b45309",
  "#4d7c0f",
  "#7c3aed",
  "#0284c7",
  "#be123c",
  "#64748b",
];

const TOOLTIP_STYLE = {
  borderRadius: "12px",
  border: "1px solid #e2ddd1",
  fontSize: "12px",
};

const readJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPreviousMonthKey(monthKey) {
  if (!MONTH_KEY_RE.test(String(monthKey || ""))) return "";
  const [yStr, mStr] = String(monthKey).split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return "";
  const prev = new Date(y, m - 2, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
}

function getTransfers(members = [], expenses = []) {
  if (!members.length || !expenses.length) return [];
  const perHead =
    expenses.reduce((s, e) => s + Number(e.amount || 0), 0) / members.length;
  const bal = Object.fromEntries(members.map((m) => [m, -perHead]));
  expenses.forEach((e) => {
    bal[e.paidBy] = (bal[e.paidBy] || 0) + Number(e.amount || 0);
  });

  const debtors = [];
  const creditors = [];
  Object.entries(bal).forEach(([name, v]) => {
    const r = Math.round(v * 100) / 100;
    if (r < -0.01) debtors.push({ name, amount: -r });
    else if (r > 0.01) creditors.push({ name, amount: r });
  });
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const out = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay > 0.01) {
      out.push({
        id: `${debtors[i].name}->${creditors[j].name}`,
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(pay),
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount <= 0.01) i += 1;
    if (creditors[j].amount <= 0.01) j += 1;
  }
  return out;
}

function formatAxisPKR(val) {
  const num = Number(val || 0);
  if (num >= 1000) return `${Math.round(num / 1000)}k`;
  return String(num);
}

export default function Dashboard() {
  const [spaces] = useState(() => {
    const parsed = readJSON(STORAGE_KEY, []);
    return Array.isArray(parsed) ? parsed : [];
  });

  const [lockedMonths, setLockedMonths] = useState(() => {
    const parsed = readJSON(LOCKED_MONTHS_KEY, {});
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  });

  const [spaceFilter, setSpaceFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState(getLocalTodayISO);

  const rawMonthKey = String(selectedDate || getLocalTodayISO()).slice(0, 7);
  const monthKey = MONTH_KEY_RE.test(rawMonthKey)
    ? rawMonthKey
    : getLocalTodayISO().slice(0, 7);
  const prevMonthKey = useMemo(() => getPreviousMonthKey(monthKey), [monthKey]);
  const isMonthLocked = Boolean(lockedMonths[monthKey]);

  const toggleLockMonth = () => {
    setLockedMonths((prev) => {
      const safePrev =
        prev && typeof prev === "object" && !Array.isArray(prev) ? prev : {};
      const next = { ...safePrev, [monthKey]: !safePrev[monthKey] };
      try {
        localStorage.setItem(LOCKED_MONTHS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const visibleSpaces = useMemo(
    () =>
      spaceFilter === "all"
        ? spaces
        : spaces.filter((s) => s.id === spaceFilter),
    [spaces, spaceFilter]
  );

  const filteredExpenses = useMemo(
    () =>
      visibleSpaces.flatMap((sp) =>
        (sp.expenses || []).map((e) => ({
          ...e,
          spaceId: sp.id,
          spaceName: sp.name,
        }))
      ),
    [visibleSpaces]
  );

  const totalSpend = useMemo(
    () => filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const pendingTransfers = useMemo(
    () =>
      visibleSpaces.reduce((count, sp) => {
        const settled = Array.isArray(sp.settledIds) ? sp.settledIds : [];
        const transfers = getTransfers(sp.members || [], sp.expenses || []);
        return count + transfers.filter((t) => !settled.includes(t.id)).length;
      }, 0),
    [visibleSpaces]
  );

  const categoryData = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      const cat = e.category || "Other";
      map[cat] = (map[cat] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses]);

  const spaceBarData = useMemo(
    () =>
      visibleSpaces.map((sp) => ({
        name: sp.name,
        total: (sp.expenses || []).reduce(
          (s, e) => s + Number(e.amount || 0),
          0
        ),
      })),
    [visibleSpaces]
  );

  const spendingSpikes = useMemo(() => {
    const currentTotals = {};
    const prevTotals = {};
    filteredExpenses.forEach((e) => {
      const key = String(e.date || "").slice(0, 7);
      const cat = e.category || "Other";
      const amt = Number(e.amount || 0);
      if (key === monthKey) currentTotals[cat] = (currentTotals[cat] || 0) + amt;
      else if (prevMonthKey && key === prevMonthKey)
        prevTotals[cat] = (prevTotals[cat] || 0) + amt;
    });

    return Object.entries(currentTotals)
      .map(([category, amount]) => {
        const prevAmount = prevTotals[category] || 0;
        if (!prevAmount || amount <= prevAmount) return null;
        const pct = Math.round(((amount - prevAmount) / prevAmount) * 100);
        return pct > 0 ? { category, pct, amount, prevAmount } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.pct - a.pct);
  }, [filteredExpenses, monthKey, prevMonthKey]);

  const kpis = [
    {
      label: "Active Spaces",
      value: visibleSpaces.length,
      icon: Wallet,
      iconClass: "sg-kpi-icon-forest",
    },
    {
      label: "Total Logged Spend",
      value: `PKR ${totalSpend.toLocaleString()}`,
      icon: Users,
      iconClass: "sg-kpi-icon-forest",
    },
    {
      label: "Pending Transfers",
      value: pendingTransfers,
      icon: Zap,
      iconClass: "sg-kpi-icon-gold",
    },
  ];

  return (
    <div className="sg-page min-h-screen flex flex-col overflow-x-hidden">
      <AppNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
        {/* Header & Controls */}
        <header className="sg-page-header flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-4 sm:pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Dash<span className="sg-serif-gold font-semibold">board</span>
            </h1>
            <p className="sg-muted text-xs sm:text-sm mt-1">
              One quick view of spending, spikes, and who needs to pay whom.
            </p>
          </div>

          <div className="sg-card rounded-2xl p-2 shadow-xs flex flex-col sm:flex-row sm:items-center gap-2">
            <select
              aria-label="Filter by space"
              value={spaceFilter}
              onChange={(e) => setSpaceFilter(e.target.value)}
              className="sg-input min-w-0 sm:w-44 rounded-xl px-3 py-2 text-sm font-medium outline-none transition-colors"
            >
              <option value="all">All Spaces</option>
              {spaces.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </select>

            <div className="relative flex items-center">
              <Calendar className="w-4 h-4 text-[#8d6b32] absolute left-3 pointer-events-none" />
              <input
                type="date"
                aria-label="Select reference date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="sg-input w-full sm:w-auto rounded-xl pl-9 pr-3 py-2 text-sm font-medium outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={toggleLockMonth}
              className={`sg-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer shrink-0 ${
                isMonthLocked ? "sg-btn-gold" : "sg-btn-forest"
              }`}
            >
              {isMonthLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5" /> Unlock Month
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-[#d8bc88]" /> Lock Month
                </>
              )}
            </button>
          </div>
        </header>

        {/* Spending Spikes vs Last Month */}
        <section className="sg-card sg-card-hover rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#ece7dc]">
            <div className="flex items-center gap-2">
              <span className="sg-spike-icon h-7 w-7 rounded-lg flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-serif text-lg font-semibold tracking-tight">
                  Spending Spikes
                </h2>
                <p className="sg-muted text-xs">
                  Comparing <strong>{monthKey}</strong> against{" "}
                  <strong className="text-[#8d6b32]">
                    {prevMonthKey || "previous month"}
                  </strong>
                </p>
              </div>
            </div>
          </div>

          {spendingSpikes.length === 0 ? (
            <p className="sg-muted text-xs pt-3.5">
              No category spikes compared to {prevMonthKey || "last month"}.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2.5 pt-3.5">
              {spendingSpikes.map((item) => (
                <div
                  key={item.category}
                  className="sg-spike-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                >
                  <span className="text-[#8d6b32] font-bold">
                    {item.category}:
                  </span>
                  <span className="sg-spike-pct inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums">
                    +{item.pct}%
                  </span>
                  <span className="sg-muted">vs last month</span>
                  <span className="font-bold tabular-nums text-[#0f766e]">
                    (PKR {item.amount.toLocaleString()})
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* KPI Cards */}
        <section className="grid sm:grid-cols-3 gap-4">
          {kpis.map(({ label, value, icon: Icon, iconClass }) => (
            <div
              key={label}
              className="sg-card sg-kpi-card rounded-2xl p-4 sm:p-5 shadow-xs flex items-start justify-between gap-3"
            >
              <div>
                <div className="sg-muted text-xs font-semibold uppercase tracking-wider">
                  {label}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold mt-2 tabular-nums">
                  {value}
                </div>
              </div>
              <div
                className={`${iconClass} h-9 w-9 rounded-xl flex items-center justify-center shrink-0`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
          ))}
        </section>

        {/* Charts */}
        <section className="grid lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 sg-card sg-card-hover rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col min-w-0">
            <div className="pb-3 border-b border-[#ece7dc]">
              <h2 className="font-serif text-lg sm:text-xl font-semibold tracking-tight">
                Category Split
              </h2>
              <p className="sg-muted text-xs">
                Where money went across logged bills
              </p>
            </div>

            {categoryData.length === 0 ? (
              <div className="sg-muted flex-1 flex items-center justify-center py-12 text-xs">
                No bills logged yet.
              </div>
            ) : (
              <>
                <div className="h-60 w-full mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="54%"
                        outerRadius="82%"
                        paddingAngle={2}
                        stroke="#ffffff"
                        strokeWidth={2}
                      >
                        {categoryData.map((entry, idx) => (
                          <Cell
                            key={entry.name}
                            fill={
                              CATEGORY_COLORS[idx % CATEGORY_COLORS.length]
                            }
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => {
                          const pct = totalSpend
                            ? Math.round((Number(value) / totalSpend) * 100)
                            : 0;
                          return [
                            `PKR ${Number(value).toLocaleString()} (${pct}%)`,
                            name,
                          ];
                        }}
                        contentStyle={TOOLTIP_STYLE}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap justify-center gap-x-3.5 gap-y-2 pt-2 border-t border-[#f0ece2]">
                  {categoryData.map((entry, idx) => (
                    <div
                      key={entry.name}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#3b4743]"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
                        }}
                      />
                      <span>{entry.name}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-7 sg-card sg-card-hover rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col min-w-0">
            <div className="pb-3 border-b border-[#ece7dc]">
              <h2 className="font-serif text-lg sm:text-xl font-semibold tracking-tight">
                Spend by Space
              </h2>
              <p className="sg-muted text-xs">
                Compare total logged spend per space
              </p>
            </div>

            {spaceBarData.length === 0 ? (
              <div className="sg-muted flex-1 flex items-center justify-center py-12 text-xs">
                Create a space to view spend comparison.
              </div>
            ) : (
              <div className="h-72 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={spaceBarData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#ece7dc"
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#475569", fontSize: 11 }}
                      axisLine={{ stroke: "#dcd5c6" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={formatAxisPKR}
                      tick={{ fill: "#475569", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [
                        `PKR ${Number(value).toLocaleString()}`,
                        "Total Spend",
                      ]}
                      contentStyle={TOOLTIP_STYLE}
                    />
                    <Bar
                      dataKey="total"
                      fill="#0c3b2e"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={68}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>
      </main>

      {isMonthLocked && (
        <div className="sg-lock-banner w-full">
          <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
              <Lock className="w-4 h-4 text-[#8d6b32] shrink-0" />
              <span className="truncate">
                <strong className="font-semibold text-[#8d6b32]">
                  {monthKey}
                </strong>{" "}
                is locked — bills in this month cannot be edited or deleted.
              </span>
            </div>
            <button
              type="button"
              onClick={toggleLockMonth}
              className="sg-btn-forest rounded-lg px-3 py-1 text-xs font-bold cursor-pointer shrink-0"
            >
              Unlock
            </button>
          </div>
        </div>
      )}

      <AppFooter />
    </div>
  );
}