const mongoose = require('mongoose');

const MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const memberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, lowercase: true, trim: true, default: '' },
  },
  { _id: false }
);

const settledTransferSchema = new mongoose.Schema(
  {
    monthKey: { type: String, required: true, trim: true, match: MONTH_KEY_REGEX }, // YYYY-MM
    from: { type: String, required: true, trim: true },
    to: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    settledAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const spaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    spaceType: {
      type: String,
      enum: ['Home', 'Hostel', 'Apartment', 'Office'],
      required: true,
    },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    members: { type: [memberSchema], default: [] },
    categories: { type: [{ type: String, trim: true }], default: [] },
    lockedMonths: { type: [{ type: String, trim: true, match: MONTH_KEY_REGEX }], default: [] }, // YYYY-MM
    settledTransfers: { type: [settledTransferSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Space', spaceSchema);