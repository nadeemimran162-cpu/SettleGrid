import React, { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw } from "lucide-react";
import AppNavbar from "../components/AppNavbar";
import AppFooter from "../components/AppFooter";

const STORAGE_KEY = "sg_spaces_ledger_v1";

function readSpaces() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getTransfers(members = [], expenses = []) {
  if (!members.length || !expenses.length) return [];
  const total = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const perHead = total / members.length;
  const bal = Object.fromEntries(members.map((m) => [m, -perHead]));

  expenses.forEach((e) => {
    const payer = e?.paidBy;
    if (!payer) return;
    bal[payer] = (bal[payer] || 0) + Number(e.amount || 0);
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

export default function Settlements() {
  const [spaces, setSpaces] = useState(readSpaces);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(spaces));
    } catch {
      // ignore storage quota errors
    }
  }, [spaces]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) {
        setSpaces(readSpaces());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggleSettled = (spaceId, transferId) => {
    setSpaces((prev) =>
      prev.map((sp) => {
        if (sp.id !== spaceId) return sp;
        const current = Array.isArray(sp.settledIds) ? sp.settledIds : [];
        return {
          ...sp,
          settledIds: current.includes(transferId)
            ? current.filter((x) => x !== transferId)
            : [...current, transferId],
        };
      })
    );
  };

  return (
    <div className="sg-page min-h-screen flex flex-col overflow-x-hidden">
      <AppNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
        <header className="sg-page-header border-b pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Settle<span className="sg-serif-gold font-semibold">ments</span>
            </h1>
            <p className="sg-muted text-xs sm:text-sm mt-1">
              Minimum transfers needed to clear balances in each space.
            </p>
          </div>
          <span className="sg-pill-summary text-xs font-semibold text-[#8d6b32] px-3 py-1 rounded-full self-start sm:self-auto">
            Auto-Calculated
          </span>
        </header>

        {spaces.length === 0 ? (
          <div className="sg-empty-dash rounded-2xl p-10 text-center text-sm">
            No spaces found. Create a space and log some bills first.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {spaces.map((sp) => {
              const members = Array.isArray(sp.members) ? sp.members : [];
              const expenses = Array.isArray(sp.expenses) ? sp.expenses : [];
              const transfers = getTransfers(members, expenses);
              const settled = Array.isArray(sp.settledIds) ? sp.settledIds : [];
              const total = expenses.reduce(
                (s, e) => s + Number(e.amount || 0),
                0
              );

              return (
                <section
                  key={sp.id}
                  className="sg-card sg-card-hover rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#ece7dc]">
                    <div className="min-w-0">
                      <h2 className="font-serif text-lg font-semibold tracking-tight text-[#0f766e] truncate">
                        {sp.name}
                      </h2>
                      <p className="sg-muted text-xs">
                        {sp.type} · {members.length} members
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] uppercase tracking-wider font-bold text-[#8d6b32]">
                        Total Spend
                      </div>
                      <div className="text-sm font-bold tabular-nums">
                        PKR {total.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {transfers.length === 0 ? (
                    <div className="sg-muted py-5 text-center text-xs">
                      All settled up — no transfers needed.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {transfers.map((t) => {
                        const isDone = settled.includes(t.id);
                        return (
                          <div
                            key={t.id}
                            className={`sg-transfer-row flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                              isDone ? "is-done" : ""
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-sm min-w-0">
                              <span
                                className={`font-semibold truncate ${
                                  isDone
                                    ? "line-through text-[#5b6762]"
                                    : "text-[#8d6b32]"
                                }`}
                              >
                                {t.from}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#a88446] shrink-0" />
                              <span
                                className={`font-semibold truncate ${
                                  isDone
                                    ? "line-through text-[#5b6762]"
                                    : "text-[#8d6b32]"
                                }`}
                              >
                                {t.to}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-sm font-bold tabular-nums">
                                PKR {t.amount.toLocaleString()}
                              </span>
                              <button
                                type="button"
                                aria-pressed={isDone}
                                onClick={() => toggleSettled(sp.id, t.id)}
                                className={`sg-settle-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                                  isDone ? "is-done" : "is-pending"
                                }`}
                              >
                                {isDone ? (
                                  <>
                                    <RotateCcw className="w-3 h-3" /> Undo
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-[#d8bc88]" />{" "}
                                    Mark Paid
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      <AppFooter />
    </div>
  );
}