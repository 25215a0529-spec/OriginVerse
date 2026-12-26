const mongoose = require('mongoose');

const timelineEventSchema = new mongoose.Schema(
  {
    year: { type: String, required: true },
    event: { type: String, required: true },
  },
  { _id: false }
);

const discoverySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, unique: true },
    description: { type: String, default: 'Concept / Topic' },
    extract: { type: String, required: true },
    thumbnail: { type: String, default: null },
    sourceUrl: { type: String, default: null },
    originYear: { type: String, default: null },
    etymology: { type: String, default: null },
    timeline: { type: [timelineEventSchema], default: [] },
    related: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Discovery', discoverySchema);