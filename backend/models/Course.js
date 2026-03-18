const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    provider: { type: String, required: true },
    description: String,
    skillsRequired: { type: [String], default: [] },
    degreeLevel: {
      type: String,
      enum: ["UG", "PG", "Diploma", "Certification", "Mixed"],
      default: "UG",
    },
    category: String,
    deliveryMode: { type: String, enum: ["online", "offline", "hybrid"], default: "online" },
    duration: String,
    language: { type: String, default: "English" },
    tags: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);
