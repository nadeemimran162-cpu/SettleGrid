const express = require('express');
const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const Space = require('../models/Space');
const auth = require('../middleware/auth');
const { getPreviousMonthKey, calculateSettlements, detectSpikes } = require('../utils/settle');

const router = express.Router();
router.use(auth);

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const toMonthKey = (dateObj) => dateObj.toISOString().slice(0, 7);

const getOwnedSpace = async (spaceId, userId) => {
  if (!isValidId(spaceId)) return null;
  return Space.findOne({ _id: spaceId, owner: userId });
};

router.get('/', async (req, res, next) => {
  try {
    const { spaceId, monthKey, category, search } = req.query;
    const space = await getOwnedSpace(spaceId, req.userId);
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    const filter = { spaceId: space._id };
    if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
      filter.monthKey = monthKey;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && String(search).trim()) {
      const q = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ note: q }, { paidBy: q }, { category: q }];
    }

    const expenses = await Expense.find(filter).sort({ date: -1, createdAt: -1 });
    return res.json({ expenses, isMonthLocked: space.lockedMonths.includes(monthKey || '') });
  } catch (err) {
    return next(err);
  }
});

router.get('/summary', async (req, res, next) => {
  try {
    const { spaceId, monthKey } = req.query;
    const space = await getOwnedSpace(spaceId, req.userId);
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    const activeMonth = /^\d{4}-\d{2}$/.test(monthKey || '')
      ? monthKey
      : new Date().toISOString().slice(0, 7);

    const prevMonth = getPreviousMonthKey(activeMonth);

    const [currentExpenses, previousExpenses] = await Promise.all([
      Expense.find({ spaceId: space._id, monthKey: activeMonth }),
      prevMonth ? Expense.find({ spaceId: space._id, monthKey: prevMonth }) : [],
    ]);

    const settlement = calculateSettlements(
      currentExpenses,
      space.members,
      space.settledTransfers,
      activeMonth
    );

    const categoryMap = new Map();
    for (const exp of currentExpenses) {
      categoryMap.set(exp.category, (categoryMap.get(exp.category) || 0) + Number(exp.amount || 0));
    }

    const byCategory = Array.from(categoryMap.entries())
      .map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 }))
      .sort((a, b) => b.amount - a.amount);

    const spikes = detectSpikes(currentExpenses, previousExpenses, 0.25);

    return res.json({
      monthKey: activeMonth,
      previousMonthKey: prevMonth,
      isLocked: space.lockedMonths.includes(activeMonth),
      expenseCount: currentExpenses.length,
      total: settlement.total,
      perHead: settlement.perHead,
      transfers: settlement.transfers,
      settled: settlement.settled,
      balances: settlement.balances,
      byCategory,
      spikes,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/export.csv', async (req, res, next) => {
  try {
    const { spaceId, monthKey } = req.query;
    const space = await getOwnedSpace(spaceId, req.userId);
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    const filter = { spaceId: space._id };
    if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
      filter.monthKey = monthKey;
    }

    const expenses = await Expense.find(filter).sort({ date: -1 });
    const escapeCsv = (val) => {
      let str = String(val ?? '');
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };

    const lines = [
      ['Date', 'Month', 'Category', 'Paid By', 'Amount', 'Note'].map(escapeCsv).join(','),
      ...expenses.map((e) =>
        [
          new Date(e.date).toISOString().slice(0, 10),
          e.monthKey,
          e.category,
          e.paidBy,
          e.amount,
          e.note,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const safeSlug = String(space.name || 'space')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'space';
    const safeMonth = monthKey && /^\d{4}-\d{2}$/.test(monthKey) ? monthKey : 'all';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="settlegrid-${safeSlug}-${safeMonth}.csv"`);
    return res.send(lines.join('\n'));
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const space = await getOwnedSpace(req.body.spaceId, req.userId);
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    const category = (req.body.category || '').trim();
    const paidBy = (req.body.paidBy || '').trim();
    const amount = Number(req.body.amount);
    const note = (req.body.note || '').trim();
    const dateObj = req.body.date ? new Date(req.body.date) : new Date();

    if (!category || !paidBy || !(amount > 0) || Number.isNaN(dateObj.getTime())) {
      return res
        .status(400)
        .json({ message: 'Category, paidBy, positive amount, and valid date are required' });
    }

    const monthKey = toMonthKey(dateObj);
    if (space.lockedMonths.includes(monthKey)) {
      return res
        .status(423)
        .json({ message: `Month ${monthKey} is locked. Unlock it first to add bills.` });
    }

    const expense = await Expense.create({
      spaceId: space._id,
      category,
      amount,
      paidBy,
      note,
      date: dateObj,
      monthKey,
      createdBy: req.userId,
    });

    return res.status(201).json({ expense });
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid expense id' });
    }

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    const space = await getOwnedSpace(expense.spaceId, req.userId);
    if (!space) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (space.lockedMonths.includes(expense.monthKey)) {
      return res.status(423).json({ message: `Month ${expense.monthKey} is locked.` });
    }

    if (req.body.category !== undefined) {
      const cat = String(req.body.category).trim();
      if (!cat) return res.status(400).json({ message: 'Category cannot be empty' });
      expense.category = cat;
    }
    if (req.body.paidBy !== undefined) {
      const payer = String(req.body.paidBy).trim();
      if (!payer) return res.status(400).json({ message: 'paidBy cannot be empty' });
      expense.paidBy = payer;
    }
    if (req.body.note !== undefined) expense.note = String(req.body.note).trim();
    if (req.body.amount !== undefined) {
      const amt = Number(req.body.amount);
      if (!(amt > 0)) return res.status(400).json({ message: 'Amount must be positive' });
      expense.amount = amt;
    }
    if (req.body.date !== undefined) {
      const d = new Date(req.body.date);
      if (Number.isNaN(d.getTime())) return res.status(400).json({ message: 'Invalid date' });
      const nextMonth = toMonthKey(d);
      if (space.lockedMonths.includes(nextMonth)) {
        return res.status(423).json({ message: `Month ${nextMonth} is locked.` });
      }
      expense.date = d;
      expense.monthKey = nextMonth;
    }

    await expense.save();
    return res.json({ expense });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid expense id' });
    }

    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    const space = await getOwnedSpace(expense.spaceId, req.userId);
    if (!space) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (space.lockedMonths.includes(expense.monthKey)) {
      return res.status(423).json({ message: `Month ${expense.monthKey} is locked.` });
    }

    await expense.deleteOne();
    return res.json({ message: 'Expense deleted' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;