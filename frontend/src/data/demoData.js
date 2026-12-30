export const STORAGE_KEY = "sg_spaces_ledger_v1";
export const LOCKED_MONTHS_KEY = "sg_locked_months_v1";

export const DEMO_SPACES = [
  {
    id: "space-hostel-1",
    name: "Johar Town Hostel",
    type: "Hostel",
    members: ["Nadeem", "Bilal", "Usman"],
    expenses: [
      {
        id: "exp-101",
        date: "2026-12-28",
        category: "Groceries",
        paidBy: "Nadeem",
        amount: 3200,
        note: "Weekly chicken, vegetables & atta",
      },
      {
        id: "exp-102",
        date: "2026-12-24",
        category: "Electricity",
        paidBy: "Bilal",
        amount: 8500,
        note: "Monthly FESCO/LESCO bill",
      },
      {
        id: "exp-103",
        date: "2026-12-19",
        category: "Internet",
        paidBy: "Usman",
        amount: 3500,
        note: "StormFiber 50Mbps package",
      },
      {
        id: "exp-104",
        date: "2026-12-14",
        category: "Gas",
        paidBy: "Nadeem",
        amount: 2100,
        note: "SNGPL cylinder refill",
      },
      {
        id: "exp-105",
        date: "2026-11-26",
        category: "Electricity",
        paidBy: "Bilal",
        amount: 7200,
        note: "November electricity bill",
      },
      {
        id: "exp-106",
        date: "2026-11-20",
        category: "Groceries",
        paidBy: "Usman",
        amount: 4100,
        note: "Monthly ration & cooking oil",
      },
      {
        id: "exp-107",
        date: "2026-11-12",
        category: "Internet",
        paidBy: "Nadeem",
        amount: 3500,
        note: "November Wi-Fi bill",
      },
    ],
  },
  {
    id: "space-office-1",
    name: "Dev Studio Office",
    type: "Office",
    members: ["Nadeem", "Hamza"],
    expenses: [
      {
        id: "exp-201",
        date: "2026-12-26",
        category: "Coffee & Tea",
        paidBy: "Hamza",
        amount: 1450,
        note: "Tea bags, milk & biscuits",
      },
      {
        id: "exp-202",
        date: "2026-12-18",
        category: "Rent",
        paidBy: "Nadeem",
        amount: 25000,
        note: "December desk space rent",
      },
      {
        id: "exp-203",
        date: "2026-12-10",
        category: "Supplies",
        paidBy: "Hamza",
        amount: 1800,
        note: "Markers, A4 sheets & extension",
      },
      {
        id: "exp-204",
        date: "2026-11-18",
        category: "Rent",
        paidBy: "Nadeem",
        amount: 25000,
        note: "November desk space rent",
      },
    ],
  },
];

export const DEMO_LOCKED_MONTHS = Object.freeze({
  "2026-11": true,
});

function isEmptySpacesRaw(raw) {
  if (!raw || !raw.trim()) return true;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length === 0;
  } catch {
    return true;
  }
}

function writeJsonIfMissing(key, value, isEmptyCheck = (raw) => !raw || !raw.trim()) {
  const existing = localStorage.getItem(key);
  if (isEmptyCheck(existing)) {
    const clone = JSON.parse(JSON.stringify(value));
    localStorage.setItem(key, JSON.stringify(clone));
  }
}

/**
 * Seeds demo data into localStorage only when no data exists yet.
 * Existing user data is never overwritten.
 */
export function seedDemoDataIfEmpty() {
  try {
    writeJsonIfMissing(STORAGE_KEY, DEMO_SPACES, isEmptySpacesRaw);
    writeJsonIfMissing(LOCKED_MONTHS_KEY, DEMO_LOCKED_MONTHS);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}