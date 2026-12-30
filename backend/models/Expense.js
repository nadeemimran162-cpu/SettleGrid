const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    spaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Space', required: true, index: true },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    amount: { type: Number, required: true, min: 0.01 },
    paidBy: { type: String, required: true, trim: true, maxlength: 60 },
    note: { type: String, trim: true, maxlength: 200, default: '' },
    date: { type: Date, required: true },
    monthKey: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}-(0[1-9]|1[0-2])$/, // YYYY-MM
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

expenseSchema.index({ spaceId: 1, monthKey: 1 });

module.exports = mongoose.model('Expense', expenseSchema);