const mongoose = require("mongoose");

const notificationPreferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: true,
    },
    emailAlerts: { type: Boolean, default: true },
    newMatchAlerts: { type: Boolean, default: true },
    deadlineReminderDays: { type: Number, default: 3 },
  },
  { timestamps: true }
);

module.exports = mongoose.model(
  "NotificationPreference",
  notificationPreferenceSchema
);
