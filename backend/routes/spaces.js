const express = require('express');
const mongoose = require('mongoose');
const Space = require('../models/Space');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth);

const DEFAULT_CATEGORIES = {
  Home: ['Electricity', 'Water', 'Gas', 'Groceries', 'Internet', 'Maintenance'],
  Hostel: ['Electricity', 'Water Tanker', 'Mess', 'Wi-Fi', 'Cleaning', 'Maintenance'],
  Apartment: ['Building Dues', 'Electricity', 'Water Pump', 'Lift/Security', 'Repairs', 'Gas'],
  Office: ['Electricity', 'Internet', 'Pantry', 'Cleaning', 'Supplies', 'Maintenance'],
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

router.get('/', async (req, res, next) => {
  try {
    const spaces = await Space.find({ owner: req.userId }).sort({ createdAt: -1 });
    return res.json({ spaces });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const name = (req.body.name || '').trim();
    const spaceType = (req.body.spaceType || '').trim();
    const rawMembers = Array.isArray(req.body.members) ? req.body.members : [];

    if (!name || !DEFAULT_CATEGORIES[spaceType]) {
      return res.status(400).json({
        message: 'Valid name and spaceType (Home, Hostel, Apartment, Office) are required',
      });
    }

    const ownerUser = await User.findById(req.userId).select('name email');
    const seenNames = new Set();
    const members = [];

    for (const m of rawMembers) {
      const memberName = (typeof m === 'string' ? m : m?.name || '').trim();
      const memberEmail = (typeof m === 'object' ? m?.email || '' : '').trim().toLowerCase();
      if (!memberName) continue;
      const key = memberName.toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      members.push({ name: memberName, email: memberEmail });
    }

    if (!members.length && ownerUser) {
      members.push({ name: ownerUser.name, email: ownerUser.email });
    }

    const categories =
      Array.isArray(req.body.categories) && req.body.categories.length
        ? [...new Set(req.body.categories.map((c) => String(c).trim()).filter(Boolean))]
        : DEFAULT_CATEGORIES[spaceType];

    const space = await Space.create({
      name,
      spaceType,
      owner: req.userId,
      members,
      categories,
      lockedMonths: [],
      settledTransfers: [],
    });

    return res.status(201).json({ space });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/members', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid space id' });
    }

    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    if (!name) {
      return res.status(400).json({ message: 'Member name is required' });
    }

    const space = await Space.findOne({ _id: req.params.id, owner: req.userId });
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    const exists = space.members.some((m) => m.name.toLowerCase() === name.toLowerCase());
    if (exists) {
      return res.status(409).json({ message: 'Member already exists in this space' });
    }

    space.members.push({ name, email });
    await space.save();
    return res.json({ space });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id/members/:memberName', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid space id' });
    }

    let decodedName = '';
    try {
      decodedName = decodeURIComponent(req.params.memberName);
    } catch {
      return res.status(400).json({ message: 'Invalid member name encoding' });
    }

    const target = decodedName.trim().toLowerCase();
    const space = await Space.findOne({ _id: req.params.id, owner: req.userId });
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    space.members = space.members.filter((m) => m.name.toLowerCase() !== target);
    await space.save();
    return res.json({ space });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/settle', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid space id' });
    }

    const monthKey = (req.body.monthKey || '').trim();
    const from = (req.body.from || '').trim();
    const to = (req.body.to || '').trim();
    const amount = Number(req.body.amount);

    if (!/^\d{4}-\d{2}$/.test(monthKey) || !from || !to || !(amount > 0)) {
      return res
        .status(400)
        .json({ message: 'Valid monthKey, from, to, and amount are required' });
    }
    if (from.toLowerCase() === to.toLowerCase()) {
      return res.status(400).json({ message: 'Sender and recipient cannot be the same' });
    }

    const space = await Space.findOne({ _id: req.params.id, owner: req.userId });
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    space.settledTransfers.push({ monthKey, from, to, amount, settledAt: new Date() });
    await space.save();
    return res.json({ space });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/lock-month', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid space id' });
    }

    const monthKey = (req.body.monthKey || '').trim();
    if (!/^\d{4}-\d{2}$/.test(monthKey)) {
      return res.status(400).json({ message: 'Valid monthKey (YYYY-MM) is required' });
    }

    const space = await Space.findOne({ _id: req.params.id, owner: req.userId });
    if (!space) {
      return res.status(404).json({ message: 'Space not found' });
    }

    const locked = space.lockedMonths.includes(monthKey);
    space.lockedMonths = locked
      ? space.lockedMonths.filter((m) => m !== monthKey)
      : [...space.lockedMonths, monthKey].sort();

    await space.save();
    return res.json({ space, isLocked: !locked });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid space id' });
    }
    const deleted = await Space.findOneAndDelete({ _id: req.params.id, owner: req.userId });
    if (!deleted) {
      return res.status(404).json({ message: 'Space not found' });
    }
    return res.json({ message: 'Space deleted' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;