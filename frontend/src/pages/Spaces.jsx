import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  UserPlus,
  Users,
  FolderKanban,
  Receipt,
  Pencil,
  Check,
  X,
  Lock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import AppNavbar from "../components/AppNavbar";
import AppFooter from "../components/AppFooter";

const STORAGE_KEY = "sg_spaces_ledger_v1";
const LOCKED_MONTHS_KEY = "sg_locked_months_v1";
const BILLS_PAGE_SIZE = 6;
const SPACE_TYPES = ["Hostel", "Home", "Office", "Apartment"];

const COMMON_CATEGORIES = [
  "Electricity",
  "Gas",
  "Water",
  "Internet",
  "Rent",
  "Maintenance",
];

const EXTRA_CATEGORIES_BY_TYPE = {
  Hostel: ["Mess / Food", "Laundry", "Cleaning"],
  Office: [
    "Office Supplies",
    "Tea / Coffee",
    "Courier / Printing",
    "Software / Tools",
  ],
  Apartment: ["Building / Society Fee", "Parking", "Security", "Cleaning"],
  Home: ["Groceries", "House Help / Maid", "Kitchen / Gas Cylinder", "Security"],
};

const getCategoriesForType = (type) => [
  ...COMMON_CATEGORIES,
  ...(EXTRA_CATEGORIES_BY_TYPE[type] || []),
  "Other",
];

function getLocalTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function readLockedMonths() {
  try {
    const raw = localStorage.getItem(LOCKED_MONTHS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function isDateMonthLocked(dateStr, lockedMap = null) {
  if (!dateStr) return false;
  const monthKey = String(dateStr).slice(0, 7);
  const locked = lockedMap || readLockedMonths();
  return Boolean(locked && locked[monthKey]);
}

const readSpaces = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function Spaces() {
  const [searchParams] = useSearchParams();
  const requestedType = searchParams.get("type") || "";
  const initialType = SPACE_TYPES.includes(requestedType)
    ? requestedType
    : "Hostel";

  const [spaces, setSpaces] = useState(readSpaces);
  const [lockedMonths, setLockedMonths] = useState(readLockedMonths);
  const [selectedSpaceId, setSelectedSpaceId] = useState(
    () => spaces[0]?.id || ""
  );
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  const [spaceName, setSpaceName] = useState("");
  const [spaceType, setSpaceType] = useState(initialType);
  const [editingSpaceId, setEditingSpaceId] = useState(null);
  const [editSpaceName, setEditSpaceName] = useState("");
  const [editSpaceType, setEditSpaceType] = useState("Hostel");

  const [memberName, setMemberName] = useState("");
  const [editingMember, setEditingMember] = useState(null);
  const [editMemberName, setEditMemberName] = useState("");

  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [category, setCategory] = useState("Electricity");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [expDate, setExpDate] = useState(getLocalTodayISO);
  const [note, setNote] = useState("");
  const [billPage, setBillPage] = useState(1);

  const showToast = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (SPACE_TYPES.includes(requestedType)) {
      setSpaceType(requestedType);
    }
  }, [requestedType]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(spaces));
    } catch {
      // ignore storage quota errors
    }
  }, [spaces]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setSpaces(readSpaces());
      if (e.key === LOCKED_MONTHS_KEY) setLockedMonths(readLockedMonths());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === selectedSpaceId) || spaces[0] || null,
    [spaces, selectedSpaceId]
  );

  const categoryOptions = useMemo(() => {
    const base = getCategoriesForType(activeSpace?.type);
    return editingExpenseId && category && !base.includes(category)
      ? [category, ...base]
      : base;
  }, [activeSpace?.type, editingExpenseId, category]);

  useEffect(() => {
    setBillPage(1);
  }, [selectedSpaceId]);

  useEffect(() => {
    if (
      activeSpace &&
      !editingExpenseId &&
      !activeSpace.members?.includes(paidBy)
    ) {
      setPaidBy(activeSpace.members?.[0] || "");
    }
  }, [activeSpace, paidBy, editingExpenseId]);

  const activeExpenses = useMemo(
    () => (Array.isArray(activeSpace?.expenses) ? activeSpace.expenses : []),
    [activeSpace]
  );

  const totalBillPages = Math.max(
    1,
    Math.ceil(activeExpenses.length / BILLS_PAGE_SIZE)
  );
  const safeBillPage = Math.min(billPage, totalBillPages);
  const billStartIdx = (safeBillPage - 1) * BILLS_PAGE_SIZE;
  const paginatedBills = useMemo(
    () => activeExpenses.slice(billStartIdx, billStartIdx + BILLS_PAGE_SIZE),
    [activeExpenses, billStartIdx]
  );
  const showingFrom = activeExpenses.length === 0 ? 0 : billStartIdx + 1;
  const showingTo = Math.min(
    billStartIdx + BILLS_PAGE_SIZE,
    activeExpenses.length
  );

  const isFormMonthLocked = isDateMonthLocked(expDate, lockedMonths);

  const resetExpenseForm = () => {
    setEditingExpenseId(null);
    setCategory("Electricity");
    setAmount("");
    setNote("");
    setExpDate(getLocalTodayISO());
    setPaidBy(activeSpace?.members?.[0] || "");
  };

  const updateActiveSpace = (updater) => {
    const targetId = activeSpace?.id;
    if (!targetId) return;
    setSpaces((prev) =>
      prev.map((sp) => (sp.id === targetId ? updater(sp) : sp))
    );
  };

  const handleCreateSpace = (e) => {
    e.preventDefault();
    const name = spaceName.trim();
    if (!name) return;
    const newSpace = {
      id: `sp_${Date.now()}`,
      name,
      type: spaceType,
      members: [],
      expenses: [],
      settledIds: [],
    };
    setSpaces((prev) => [...prev, newSpace]);
    setSelectedSpaceId(newSpace.id);
    setSpaceName("");
    showToast(`Space "${name}" created`);
  };

  const startEditSpace = (sp, e) => {
    e.stopPropagation();
    setEditingSpaceId(sp.id);
    setEditSpaceName(sp.name);
    setEditSpaceType(sp.type || "Hostel");
  };

  const saveEditSpace = (id, e) => {
    e.stopPropagation();
    const name = editSpaceName.trim();
    if (!name) return;
    setSpaces((prev) =>
      prev.map((sp) =>
        sp.id === id ? { ...sp, name, type: editSpaceType } : sp
      )
    );
    setEditingSpaceId(null);
    showToast("Space updated");
  };

  const handleDeleteSpace = (sp, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete space "${sp.name}" and all its bills?`)) return;
    const next = spaces.filter((s) => s.id !== sp.id);
    setSpaces(next);
    if (activeSpace?.id === sp.id) {
      setSelectedSpaceId(next[0]?.id || "");
      resetExpenseForm();
    }
    showToast("Space deleted");
  };

  const handleAddMember = (e) => {
    e.preventDefault();
    if (!activeSpace) return;
    const m = memberName.trim();
    if (!m || activeSpace.members.includes(m)) return;
    updateActiveSpace((sp) => ({ ...sp, members: [...sp.members, m] }));
    setMemberName("");
    showToast(`Member "${m}" added`);
  };

  const saveEditMember = (oldName) => {
    if (!activeSpace) return;
    const newName = editMemberName.trim();
    if (!newName || newName === oldName) return setEditingMember(null);
    if (activeSpace.members.includes(newName)) {
      return showToast("Member name already exists");
    }

    updateActiveSpace((sp) => ({
      ...sp,
      members: sp.members.map((x) => (x === oldName ? newName : x)),
      expenses: (sp.expenses || []).map((exp) =>
        exp.paidBy === oldName ? { ...exp, paidBy: newName } : exp
      ),
      settledIds: (sp.settledIds || []).map((sid) => {
        const [from, to] = sid.split("->");
        return `${from === oldName ? newName : from}->${
          to === oldName ? newName : to
        }`;
      }),
    }));
    if (paidBy === oldName) setPaidBy(newName);
    setEditingMember(null);
    showToast(`Renamed "${oldName}" to "${newName}"`);
  };

  const handleRemoveMember = (m) => {
    if (!activeSpace) return;
    const hasBills = (activeSpace.expenses || []).some((e) => e.paidBy === m);
    if (
      hasBills &&
      !window.confirm(
        `"${m}" has logged bills. Remove anyway? (Their name will remain on old bills.)`
      )
    ) {
      return;
    }
    updateActiveSpace((sp) => ({
      ...sp,
      members: sp.members.filter((x) => x !== m),
    }));
    showToast(`Member "${m}" removed`);
  };

  const startEditExpense = (exp) => {
    if (isDateMonthLocked(exp.date, lockedMonths)) {
      return showToast("This month is locked — unlock it on Dashboard to edit");
    }
    setEditingExpenseId(exp.id);
    setCategory(exp.category || "Other");
    setAmount(String(exp.amount || ""));
    setPaidBy(exp.paidBy || "");
    setExpDate(exp.date || getLocalTodayISO());
    setNote(exp.note || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveExpense = (e) => {
    e.preventDefault();
    if (!activeSpace) return;
    if (isDateMonthLocked(expDate, lockedMonths)) {
      return showToast("This month is locked — cannot add or edit bills");
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0 || !paidBy) {
      return showToast("Please enter a valid amount and select who paid");
    }

    if (editingExpenseId) {
      updateActiveSpace((sp) => ({
        ...sp,
        expenses: (sp.expenses || []).map((x) =>
          x.id === editingExpenseId
            ? {
                ...x,
                category,
                amount: amt,
                paidBy,
                date: expDate,
                note: note.trim(),
              }
            : x
        ),
      }));
      showToast("Bill updated");
    } else {
      const newExp = {
        id: `exp_${Date.now()}`,
        category,
        amount: amt,
        paidBy,
        date: expDate,
        note: note.trim(),
      };
      updateActiveSpace((sp) => ({
        ...sp,
        expenses: [newExp, ...(sp.expenses || [])],
      }));
      setBillPage(1);
      showToast("Bill added");
    }
    resetExpenseForm();
  };

  const handleDeleteExpense = (exp) => {
    if (!activeSpace) return;
    if (isDateMonthLocked(exp.date, lockedMonths)) {
      return showToast("This month is locked — cannot delete bills");
    }
    if (!window.confirm(`Delete ${exp.category} bill (PKR ${exp.amount})?`)) {
      return;
    }
    updateActiveSpace((sp) => ({
      ...sp,
      expenses: (sp.expenses || []).filter((x) => x.id !== exp.id),
    }));
    if (editingExpenseId === exp.id) resetExpenseForm();
    showToast("Bill deleted");
  };

  return (
    <div className="sg-page min-h-screen flex flex-col overflow-x-hidden">
      <AppNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-6 py-6 sm:py-8 space-y-5 sm:space-y-6">
        <header className="sg-page-header border-b pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Spaces &amp;{" "}
              <span className="sg-serif-gold font-semibold">Bills</span>
            </h1>
            <p className="sg-muted text-xs sm:text-sm mt-1">
              Create spaces, manage members, and add or edit bills anytime.
            </p>
          </div>
          <span className="sg-pill-summary text-xs font-semibold text-[#8d6b32] px-3 py-1 rounded-full self-start sm:self-auto">
            Ledger Setup
          </span>
        </header>

        <div className="grid lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Left Column: Spaces & Members */}
          <div className="lg:col-span-4 space-y-5 min-w-0">
            <section className="sg-card sg-card-hover rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-2.5 border-b border-[#ece7dc]">
                <span className="h-2 w-2 rounded-full bg-[#b5945b] shrink-0" />
                <FolderKanban className="w-4 h-4 text-[#0c3b2e]" />
                <h2 className="font-serif text-lg font-semibold tracking-tight">
                  Your Spaces
                </h2>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {spaces.length === 0 ? (
                  <p className="sg-muted text-xs py-3 text-center">
                    No spaces yet. Create your first one below.
                  </p>
                ) : (
                  spaces.map((sp) => {
                    const active = activeSpace?.id === sp.id;
                    const isEditing = editingSpaceId === sp.id;
                    return (
                      <div
                        key={sp.id}
                        onClick={() => {
                          if (!isEditing) {
                            setSelectedSpaceId(sp.id);
                            resetExpenseForm();
                          }
                        }}
                        className={`sg-space-item rounded-xl border px-3 py-2.5 ${
                          isEditing ? "" : "cursor-pointer"
                        } ${active ? "is-active" : ""}`}
                      >
                        {isEditing ? (
                          <div
                            className="space-y-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editSpaceName}
                              onChange={(e) => setEditSpaceName(e.target.value)}
                              className="w-full rounded-lg border border-[#a88446] bg-white px-2.5 py-1.5 text-sm outline-none"
                            />
                            <div className="flex items-center gap-2">
                              <select
                                value={editSpaceType}
                                onChange={(e) =>
                                  setEditSpaceType(e.target.value)
                                }
                                className="flex-1 rounded-lg border border-[#dcd5c6] bg-white px-2 py-1 text-xs outline-none"
                              >
                                {SPACE_TYPES.map((type) => (
                                  <option key={type} value={type}>
                                    {type}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={(e) => saveEditSpace(sp.id, e)}
                                className="sg-btn-forest p-1.5 rounded-lg cursor-pointer"
                                title="Save"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSpaceId(null);
                                }}
                                className="p-1.5 rounded-lg bg-slate-200 text-slate-700 hover:bg-slate-300 cursor-pointer"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#0f766e] truncate">
                                {sp.name}
                              </div>
                              <div className="sg-muted text-[11px]">
                                {sp.type} · {sp.members?.length || 0} members
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => startEditSpace(sp, e)}
                                className="p-1.5 rounded-lg text-[#8d6b32] hover:bg-[#e9dfca] transition-colors cursor-pointer"
                                title="Rename space"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteSpace(sp, e)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Delete space"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleCreateSpace}
                className="space-y-2.5 pt-2.5 border-t border-[#ece7dc]"
              >
                <input
                  type="text"
                  placeholder="New space name (e.g., Room 12)"
                  value={spaceName}
                  onChange={(e) => setSpaceName(e.target.value)}
                  className="sg-input w-full min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={spaceType}
                    onChange={(e) => setSpaceType(e.target.value)}
                    className="sg-input flex-1 min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                  >
                    {SPACE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="sg-btn sg-btn-forest inline-flex items-center justify-center gap-1 rounded-xl px-3.5 py-2 text-sm font-bold cursor-pointer shadow-xs shrink-0"
                  >
                    <Plus className="w-4 h-4 text-[#d8bc88]" /> Create
                  </button>
                </div>
              </form>
            </section>

            {activeSpace && (
              <section className="sg-card sg-card-hover rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2 pb-2.5 border-b border-[#ece7dc]">
                  <span className="h-2 w-2 rounded-full bg-[#b5945b] shrink-0" />
                  <Users className="w-4 h-4 text-[#0c3b2e]" />
                  <h2 className="font-serif text-lg font-semibold tracking-tight">
                    Members ({activeSpace.members.length})
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {activeSpace.members.length === 0 ? (
                    <span className="sg-muted text-xs">
                      Add at least 2 members to split bills.
                    </span>
                  ) : (
                    activeSpace.members.map((m) =>
                      editingMember === m ? (
                        <div
                          key={m}
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-[#a88446] px-2 py-0.5"
                        >
                          <input
                            type="text"
                            value={editMemberName}
                            onChange={(e) => setEditMemberName(e.target.value)}
                            className="w-24 text-xs font-semibold text-[#8d6b32] outline-none bg-transparent"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => saveEditMember(m)}
                            className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                            title="Save name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingMember(null)}
                            className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span
                          key={m}
                          className="sg-member-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors"
                        >
                          {m}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMember(m);
                              setEditMemberName(m);
                            }}
                            className="hover:text-[#0c3b2e] cursor-pointer"
                            title="Rename member"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(m)}
                            className="hover:text-rose-600 cursor-pointer"
                            title="Remove member"
                          >
                            ×
                          </button>
                        </span>
                      )
                    )
                  )}
                </div>

                <form onSubmit={handleAddMember} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Member name"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    className="sg-input flex-1 min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                  />
                  <button
                    type="submit"
                    className="sg-btn sg-btn-forest inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-bold cursor-pointer shadow-xs shrink-0"
                  >
                    <UserPlus className="w-4 h-4 text-[#d8bc88]" /> Add
                  </button>
                </form>
              </section>
            )}
          </div>

          {/* Right Column: Add / Edit Expense + Ledger */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {!activeSpace ? (
              <div className="sg-empty-dash rounded-2xl p-10 text-center text-sm transition-colors">
                Create or select a space on the left to start adding bills.
              </div>
            ) : (
              <>
                <section
                  className={`sg-card rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 ${
                    editingExpenseId ? "sg-card-editing" : "sg-card-hover"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ece7dc]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#b5945b] shrink-0" />
                      <Receipt className="w-4 h-4 text-[#0c3b2e] shrink-0" />
                      <h2 className="font-serif text-lg sm:text-xl font-semibold tracking-tight truncate">
                        {editingExpenseId ? "Edit Expense" : "Add Expense"} —{" "}
                        <span className="text-[#0f766e]">
                          {activeSpace.name}
                        </span>
                      </h2>
                    </div>
                    {editingExpenseId && (
                      <button
                        type="button"
                        onClick={resetExpenseForm}
                        className="text-xs font-semibold text-[#8d6b32] hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  {isFormMonthLocked && (
                    <div className="rounded-xl border border-[#e6d5b2] bg-[#fbf6ea] px-3.5 py-2 text-xs font-semibold text-[#8d6b32] flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {String(expDate).slice(0, 7)} is locked on Dashboard.
                        Switch date or unlock the month to save bills.
                      </span>
                    </div>
                  )}

                  <form
                    onSubmit={handleSaveExpense}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                  >
                    <select
                      aria-label="Expense category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="sg-input min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                    >
                      {categoryOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      step="any"
                      placeholder="Amount (PKR)"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="sg-input min-w-0 rounded-xl px-3 py-2 text-sm tabular-nums outline-none transition-colors"
                    />

                    <select
                      aria-label="Paid by member"
                      value={paidBy}
                      onChange={(e) => setPaidBy(e.target.value)}
                      className="sg-input min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                    >
                      <option value="">Paid by...</option>
                      {activeSpace.members.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>

                    <input
                      type="date"
                      aria-label="Expense date"
                      value={expDate}
                      onChange={(e) => setExpDate(e.target.value)}
                      className="sg-input min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                    />

                    <input
                      type="text"
                      placeholder="Short note (optional)"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className="sg-input min-w-0 rounded-xl px-3 py-2 text-sm outline-none transition-colors"
                    />

                    <button
                      type="submit"
                      disabled={isFormMonthLocked}
                      className={`sg-btn inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed ${
                        editingExpenseId
                          ? "bg-[#a88446] text-white hover:bg-[#8d6b32]"
                          : "sg-btn-forest"
                      }`}
                    >
                      {editingExpenseId ? (
                        <>
                          <Check className="w-4 h-4" /> Update Bill
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 text-[#d8bc88]" /> Add Bill
                        </>
                      )}
                    </button>
                  </form>
                </section>

                <section className="sg-card sg-card-hover rounded-2xl shadow-xs overflow-hidden">
                  <div className="px-4 sm:px-5 py-3.5 border-b border-[#ece7dc] flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#b5945b] shrink-0" />
                    <h3 className="font-serif text-lg font-semibold tracking-tight">
                      Logged Bills ({activeExpenses.length})
                    </h3>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-[#f0ece2]">
                    {paginatedBills.length === 0 ? (
                      <div className="sg-muted px-4 py-8 text-center text-xs">
                        No bills added yet in this space.
                      </div>
                    ) : (
                      paginatedBills.map((exp) => {
                        const locked = isDateMonthLocked(exp.date, lockedMonths);
                        return (
                          <div
                            key={exp.id}
                            className={`p-4 space-y-2 transition-colors ${
                              editingExpenseId === exp.id
                                ? "bg-[#fbf6ea]"
                                : "hover:bg-[#faf8f3]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="sg-badge-cat inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
                                  {exp.category}
                                </span>
                                <div className="text-xs font-semibold text-[#8d6b32] mt-1">
                                  Paid by {exp.paidBy}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-sm font-bold tabular-nums">
                                  PKR {Number(exp.amount || 0).toLocaleString()}
                                </div>
                                <div className="sg-muted text-[11px] tabular-nums inline-flex items-center gap-1 justify-end">
                                  {exp.date}
                                  {locked && (
                                    <Lock className="w-3 h-3 text-[#8d6b32]" />
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="sg-muted text-xs truncate">
                                {exp.note || "—"}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => startEditExpense(exp)}
                                  className="p-1.5 rounded-lg text-[#8d6b32] hover:bg-[#efe6d2] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  title={
                                    locked ? "Month locked" : "Edit bill"
                                  }
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() => handleDeleteExpense(exp)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  title={
                                    locked ? "Month locked" : "Delete bill"
                                  }
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="sg-table-head text-xs font-bold uppercase tracking-wide">
                        <tr>
                          <th className="px-5 py-3">Date</th>
                          <th className="px-5 py-3">Category</th>
                          <th className="px-5 py-3">Paid By</th>
                          <th className="px-5 py-3">Note</th>
                          <th className="px-5 py-3 text-right">Amount</th>
                          <th className="px-5 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0ece2]">
                        {paginatedBills.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="sg-muted px-5 py-8 text-center text-xs"
                            >
                              No bills added yet in this space.
                            </td>
                          </tr>
                        ) : (
                          paginatedBills.map((exp) => {
                            const locked = isDateMonthLocked(
                              exp.date,
                              lockedMonths
                            );
                            return (
                              <tr
                                key={exp.id}
                                className={`transition-colors ${
                                  editingExpenseId === exp.id
                                    ? "bg-[#fbf6ea]"
                                    : "hover:bg-[#faf8f3]"
                                }`}
                              >
                                <td className="sg-muted px-5 py-3 tabular-nums whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1">
                                    {exp.date}
                                    {locked && (
                                      <Lock className="w-3 h-3 text-[#8d6b32]" />
                                    )}
                                  </span>
                                </td>
                                <td className="px-5 py-3 whitespace-nowrap">
                                  <span className="sg-badge-cat inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                    {exp.category}
                                  </span>
                                </td>
                                <td className="px-5 py-3 font-semibold text-[#8d6b32]">
                                  {exp.paidBy}
                                </td>
                                <td className="sg-muted px-5 py-3">
                                  {exp.note || "—"}
                                </td>
                                <td className="px-5 py-3 text-right font-bold tabular-nums whitespace-nowrap">
                                  PKR{" "}
                                  {Number(exp.amount || 0).toLocaleString()}
                                </td>
                                <td className="px-5 py-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    disabled={locked}
                                    onClick={() => startEditExpense(exp)}
                                    className="p-1.5 rounded-lg text-[#8d6b32] hover:bg-[#efe6d2] transition-colors cursor-pointer mr-1 disabled:opacity-40 disabled:cursor-not-allowed"
                                    title={
                                      locked ? "Month locked" : "Edit bill"
                                    }
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={locked}
                                    onClick={() => handleDeleteExpense(exp)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                    title={
                                      locked ? "Month locked" : "Delete bill"
                                    }
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  {activeExpenses.length > BILLS_PAGE_SIZE && (
                    <div className="sg-pagination-bar px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="sg-pill-summary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold tabular-nums shadow-xs">
                        Showing{" "}
                        <span className="font-bold text-[#0f766e]">
                          {showingFrom}–{showingTo}
                        </span>{" "}
                        of{" "}
                        <span className="font-bold text-[#0c3b2e]">
                          {activeExpenses.length}
                        </span>{" "}
                        bills
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap justify-center">
                        <button
                          type="button"
                          onClick={() =>
                            setBillPage((p) => Math.max(1, p - 1))
                          }
                          disabled={safeBillPage === 1}
                          className="sg-page-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 text-[#a88446]" />
                          Prev
                        </button>

                        {Array.from(
                          { length: totalBillPages },
                          (_, i) => i + 1
                        ).map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setBillPage(num)}
                            aria-current={
                              num === safeBillPage ? "page" : undefined
                            }
                            className={`sg-page-num min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                              num === safeBillPage ? "is-active" : ""
                            }`}
                          >
                            {num}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() =>
                            setBillPage((p) => Math.min(totalBillPages, p + 1))
                          }
                          disabled={safeBillPage === totalBillPages}
                          className="sg-page-btn inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold shadow-xs cursor-pointer"
                        >
                          Next
                          <ChevronRight className="w-3.5 h-3.5 text-[#a88446]" />
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="sg-toast fixed bottom-5 right-5 z-50 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}

      <AppFooter />
    </div>
  );
}