const mongoose = require("mongoose");

const scholarshipSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true },
        amount: { type: Number, default: 0 },
        currency: { type: String, default: "USD" },
        provider: { type: String, required: true },
        applicationUrl: String,
        deadline: Date,
        tags: { type: [String], default: [] },
        isActive: { type: Boolean, default: true },
        criteria: {
            minCGPA: { type: Number, default: 0 },
            majorRequired: { type: [String], default: [] },
            yearOfStudy: { type: [String], default: [] },
            qualifications: { type: [String], default: [] },
            categories: { type: [String], default: [] },
            genders: { type: [String], default: [] },
            skills: { type: [String], default: [] },
            incomeCategories: { type: [String], default: [] },
            preferredLocations: { type: [String], default: [] },
        },
        analytics: {
            totalApplications: { type: Number, default: 0 },
            lastApplicationAt: Date,
        },
        organization: String,
        createdAt: { type: Date, default: Date.now },
        updatedAt: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

scholarshipSchema.index({ deadline: 1 });
scholarshipSchema.index({ "criteria.minCGPA": 1 });
scholarshipSchema.index({ tags: 1 });
scholarshipSchema.index({ title: "text", description: "text", provider: "text" });

module.exports = mongoose.model("Scholarship", scholarshipSchema);
