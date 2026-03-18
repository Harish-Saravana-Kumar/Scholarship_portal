const mongoose = require("mongoose");
const Application = require("../models/Application");
const Scholarship = require("../models/Scholarship");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { emitEvent } = require("../utils/eventBus");

const toSafeId = (value) => (value ? value.toString() : "");

const ALLOWED_STATUSES = ["pending", "under-review", "approved", "rejected"];

const sanitizeDocuments = (raw) => {
    if (!raw) return [];
    if (Array.isArray(raw)) {
        return raw.map((doc) => doc.trim()).filter(Boolean);
    }
    if (typeof raw === "string") {
        return raw
            .split(",")
            .map((doc) => doc.trim())
            .filter(Boolean);
    }
    return [];
};

const ensureStudentAccess = (req, studentId) => {
    if (req.user.role === "admin") {
        return;
    }

    if (studentId.toString() !== req.user.id.toString()) {
        throw new ApiError(403, "You can only view your own applications");
    }
};

const submitApplication = asyncHandler(async (req, res) => {
    const { scholarshipId, essay, documents } = req.body;

    if (!scholarshipId) {
        throw new ApiError(400, "Scholarship ID is required");
    }

    if (!mongoose.Types.ObjectId.isValid(scholarshipId)) {
        throw new ApiError(400, "Invalid scholarship identifier supplied");
    }

    const payload = {
        studentId: req.user.id,
        scholarshipId,
        essay,
        documents: sanitizeDocuments(documents),
    };

    const application = await Application.create(payload);

    await Scholarship.findByIdAndUpdate(scholarshipId, {
        $inc: { "analytics.totalApplications": 1 },
        "analytics.lastApplicationAt": new Date(),
    });

    emitEvent("application:created", {
        applicationId: toSafeId(application._id),
        studentId: toSafeId(application.studentId),
        scholarshipId: toSafeId(application.scholarshipId),
        status: application.status,
    });

    res
        .status(201)
        .json(new ApiResponse(201, application, "Application submitted successfully"));
});

const listApplicationsForStudent = asyncHandler(async (req, res) => {
    const paramId = req.params.studentId;
    const resolvedId = (paramId === "me" ? req.user.id : paramId).toString();

    if (!mongoose.Types.ObjectId.isValid(resolvedId)) {
        throw new ApiError(400, "Invalid student identifier supplied");
    }

    ensureStudentAccess(req, resolvedId);

    const applications = await Application.find({ studentId: resolvedId })
        .populate("scholarshipId", "title provider deadline amount")
        .sort({ appliedAt: -1 });

    res.json(new ApiResponse(200, applications));
});

const getApplicationById = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        throw new ApiError(400, "Invalid application identifier supplied");
    }

    const application = await Application.findById(req.params.id).populate(
        "scholarshipId",
        "title provider deadline amount"
    );

    if (!application) {
        throw new ApiError(404, "Application not found");
    }

    ensureStudentAccess(req, application.studentId);

    res.json(new ApiResponse(200, application));
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
    const { status, reviewerNotes } = req.body;

    if (!status) {
        throw new ApiError(400, "Status is required");
    }

    if (!ALLOWED_STATUSES.includes(status)) {
        throw new ApiError(400, "Invalid status supplied");
    }

    const application = await Application.findByIdAndUpdate(
        req.params.id,
        {
            status,
            reviewerNotes,
            lastStatusBy: req.user.id,
        },
        { new: true }
    );

    if (!application) {
        throw new ApiError(404, "Application not found");
    }

    emitEvent("application:statusChanged", {
        applicationId: toSafeId(application._id),
        studentId: toSafeId(application.studentId),
        scholarshipId: toSafeId(application.scholarshipId),
        status: application.status,
    });

    res.json(new ApiResponse(200, application, "Application status updated"));
});

const getSummaryByScholarship = asyncHandler(async (req, res) => {
    const summary = await Application.aggregate([
        {
            $group: {
                _id: "$scholarshipId",
                totalApplications: { $sum: 1 },
            },
        },
        {
            $lookup: {
                from: "scholarships",
                localField: "_id",
                foreignField: "_id",
                as: "scholarship",
            },
        },
        { $unwind: "$scholarship" },
        {
            $project: {
                _id: 0,
                scholarshipId: "$scholarship._id",
                title: "$scholarship.title",
                totalApplications: 1,
                deadline: "$scholarship.deadline",
            },
        },
        { $sort: { totalApplications: -1 } },
    ]);

    res.json(new ApiResponse(200, summary));
});

const listAllApplications = asyncHandler(async (req, res) => {
    const { status, scholarshipId, studentId } = req.query;
    const filter = {};

    if (status && ALLOWED_STATUSES.includes(status)) {
        filter.status = status;
    }

    if (scholarshipId) {
        if (!mongoose.Types.ObjectId.isValid(scholarshipId)) {
            throw new ApiError(400, "Invalid scholarship identifier supplied");
        }
        filter.scholarshipId = scholarshipId;
    }

    if (studentId) {
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            throw new ApiError(400, "Invalid student identifier supplied");
        }
        filter.studentId = studentId;
    }

    const applications = await Application.find(filter)
        .populate("scholarshipId", "title provider deadline amount")
        .populate("studentId", "name email profile");

    res.json(new ApiResponse(200, applications));
});

module.exports = {
    submitApplication,
    listApplicationsForStudent,
    getApplicationById,
    updateApplicationStatus,
    getSummaryByScholarship,
    listAllApplications,
};
