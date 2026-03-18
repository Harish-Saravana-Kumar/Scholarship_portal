const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
    {
        studentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        scholarshipId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Scholarship",
            required: true,
        },
        status: {
            type: String,
            enum: ["pending", "under-review", "approved", "rejected"],
            default: "pending",
        },
        appliedAt: { type: Date, default: Date.now },
        essay: { type: String, trim: true },
        documents: { type: [String], default: [] },
        reviewerNotes: { type: String, trim: true },
        lastStatusBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Application", applicationSchema);
