const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const getPreviousMonthKey = (monthKey) => {
  if (!monthKey || typeof monthKey !== 'string') return null;
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return null;
  const prevDate = new Date(Date.UTC(y, m - 2, 1));
  const py = prevDate.getUTCFullYear();
  const pm = String(prevDate.getUTCMonth() + 1).padStart(2, '0');
  return `${py}-${pm}`;
};

/**
 * Equal-split minimum-transfer settlement engine.
 * Excludes transfers already marked settled for monthKey.
 */
const calculateSettlements = (expenses, members, settledTransfers = [], monthKey = '') => {
  const memberNames = Array.from(
    new Set([
      ...(members || []).map((m) => String(m?.name || '').trim()).filter(Boolean),
      ...(expenses || []).map((e) => String(e?.paidBy || '').trim()).filter(Boolean),
    ])
  );

  const total = round2((expenses || []).reduce((sum, e) => sum + Number(e?.amount || 0), 0));
  if (!memberNames.length || total <= 0) {
    return { total, perHead: 0, transfers: [], settled: [], balances: [] };
  }

  const perHead = round2(total / memberNames.length);
  const paidMap = new Map(memberNames.map((name) => [name, 0]));

  for (const exp of expenses || []) {
    const payer = String(exp?.paidBy || '').trim();
    if (!payer) continue;
    paidMap.set(payer, round2((paidMap.get(payer) || 0) + Number(exp?.amount || 0)));
  }

  const netMap = new Map();
  for (const name of memberNames) {
    netMap.set(name, round2((paidMap.get(name) || 0) - perHead));
  }

  // Apply already-settled transfers for this month to net balances
  const monthSettled = (settledTransfers || []).filter((t) => t?.monthKey === monthKey);
  for (const s of monthSettled) {
    const from = String(s?.from || '').trim();
    const to = String(s?.to || '').trim();
    const amt = Number(s?.amount || 0);
    if (!from || !to || !(amt > 0)) continue;
    netMap.set(from, round2((netMap.get(from) || 0) + amt));
    netMap.set(to, round2((netMap.get(to) || 0) - amt));
  }

  const debtors = [];
  const creditors = [];

  for (const [name, net] of netMap.entries()) {
    if (net < -0.01) debtors.push({ name, amount: Math.abs(net) });
    else if (net > 0.01) creditors.push({ name, amount: net });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const amt = round2(Math.min(debtors[i].amount, creditors[j].amount));
    if (amt > 0.01) {
      transfers.push({ from: debtors[i].name, to: creditors[j].name, amount: amt });
    }
    debtors[i].amount = round2(debtors[i].amount - amt);
    creditors[j].amount = round2(creditors[j].amount - amt);
    if (debtors[i].amount <= 0.01) i += 1;
    if (creditors[j].amount <= 0.01) j += 1;
  }

  const balances = memberNames.map((name) => ({
    name,
    paid: round2(paidMap.get(name) || 0),
    share: perHead,
    net: round2((paidMap.get(name) || 0) - perHead),
  }));

  return { total, perHead, transfers, settled: monthSettled, balances };
};

/**
 * Flags any category rising >= 25% vs previous month.
 */
const detectSpikes = (currentExpenses, previousExpenses, threshold = 0.25) => {
  const sumByCat = (list) => {
    const map = new Map();
    for (const item of list || []) {
      const cat = String(item?.category || 'Other').trim() || 'Other';
      map.set(cat, round2((map.get(cat) || 0) + Number(item?.amount || 0)));
    }
    return map;
  };

  const currMap = sumByCat(currentExpenses);
  const prevMap = sumByCat(previousExpenses);
  const alerts = [];

  for (const [category, currentAmount] of currMap.entries()) {
    const previousAmount = prevMap.get(category) || 0;
    if (previousAmount <= 0) continue;
    const changeRatio = (currentAmount - previousAmount) / previousAmount;
    if (changeRatio >= threshold) {
      alerts.push({
        category,
        currentAmount,
        previousAmount,
        changePercent: Math.round(changeRatio * 100),
      });
    }
  }

  return alerts.sort((a, b) => b.changePercent - a.changePercent);
};

module.exports = { getPreviousMonthKey, calculateSettlements, detectSpikes };