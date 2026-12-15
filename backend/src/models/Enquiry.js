const mongoose = require('mongoose');

/** A lead submitted from the website home-page form. */
const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },
    mobile: { type: String, trim: true, index: true },
    loanType: String,
    // every answer, in the order of the form at the time of submission
    answers: [{ _id: false, key: String, label: String, value: String }],
    status: { type: String, enum: ['new', 'contacted', 'converted', 'closed'], default: 'new', index: true },
    notes: { type: String, default: '' },
    source: { type: String, default: 'website' },
    page: String,
    ip: String,
    userAgent: String,
    handledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Enquiry', enquirySchema);
