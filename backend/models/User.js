const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const profileSchema = new mongoose.Schema(
    {
        cgpa: { type: Number, min: 0, max: 10 },
        gender: {
            type: String,
            enum: [
                "male",
                "female",
                "non-binary",
                "prefer-not-to-say",
                "other",
            ],
            default: "prefer-not-to-say",
        },
        qualification: {
            type: String,
            enum: ["UG", "PG", "Diploma", "Other"],
            default: "UG",
        },
        major: String,
        department: String,
        incomeCategory: {
            type: String,
            enum: ["low", "middle", "high", "unknown"],
            default: "unknown",
        },
        skills: { type: [String], default: [] },
        interests: { type: [String], default: [] },
        preferredLocations: { type: [String], default: [] },
        quizResponses: {
            type: [
                new mongoose.Schema(
                    {
                        questionKey: String,
                        value: mongoose.Schema.Types.Mixed,
                        updatedAt: { type: Date, default: Date.now },
                    },
                    { _id: false }
                ),
            ],
            default: [],
        },
        quizCompleted: { type: Boolean, default: false },
        lastUpdatedAt: Date,
    },
    { _id: false }
);

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: { type: String, required: true, select: false },
        role: { type: String, enum: ["student", "admin"], default: "student" },
        onboardingStatus: {
            type: String,
            enum: ["quiz-pending", "quiz-complete"],
            default: "quiz-pending",
        },
        profile: { type: profileSchema, default: () => ({}) },
        notificationSettings: {
            emailAlerts: { type: Boolean, default: true },
            newMatchAlerts: { type: Boolean, default: true },
            deadlineReminderDays: { type: Number, default: 3 },
        },
        lastLoginAt: Date,
    },
    { timestamps: true }
);

userSchema.pre("save", async function save() {
    if (!this.isModified("password")) {
        return;
    }

    this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateAuthToken = function generateAuthToken() {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        {
            sub: this._id.toString(),
            role: this.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRY || "2d" }
    );
};

userSchema.methods.toJSON = function toJSON() {
    const obj = this.toObject({ virtuals: true });
    delete obj.password;
    return obj;
};

module.exports = mongoose.model("User", userSchema);