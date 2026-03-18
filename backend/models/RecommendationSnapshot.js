const mongoose = require("mongoose");

const recommendationSnapshotSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    scholarships: [{ type: mongoose.Schema.Types.ObjectId, ref: "Scholarship" }],
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
    metadata: {
      filtersApplied: { type: Object, default: {} },
      engineVersion: { type: String, default: "v1" },
      explanation: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "RecommendationSnapshot",
  recommendationSnapshotSchema
);
