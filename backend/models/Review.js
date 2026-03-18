const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema({
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application'
    },
    reviewerName: String,
    rating: Number,
    comments: String,
    decision: String,
    reviewedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Review", reviewSchema);
