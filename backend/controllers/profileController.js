const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.json(new ApiResponse(200, user.profile, "Profile fetched"));
});

const updateProfile = asyncHandler(async (req, res) => {
  const incoming =
    req.body && typeof req.body.profile === "object"
      ? req.body.profile
      : req.body;

  if (!Object.keys(incoming || {}).length) {
    throw new ApiError(400, "Profile payload cannot be empty");
  }

  const updates = Object.entries(incoming).reduce((acc, [key, value]) => {
    acc[`profile.${key}`] = value;
    return acc;
  }, {});

  updates.onboardingStatus = "quiz-complete";
  updates["profile.lastUpdatedAt"] = new Date();

  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
  });

  res.json(new ApiResponse(200, user.profile, "Profile updated"));
});

const submitQuizResponses = asyncHandler(async (req, res) => {
  const requiredFields = ["cgpa", "gender", "qualification", "major", "incomeCategory", "skills", "preferredLocations"];
  const missing = requiredFields.filter((field) => req.body[field] === undefined);

  if (missing.length) {
    throw new ApiError(400, `Missing quiz answers: ${missing.join(", ")}`);
  }

  const existingProfile = req.currentUserDocument?.profile || {};

  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      profile: {
        ...existingProfile,
        ...req.body,
        quizCompleted: true,
        lastUpdatedAt: new Date(),
      },
      onboardingStatus: "quiz-complete",
    },
    { new: true }
  );

  res.json(new ApiResponse(200, user.profile, "Quiz submitted"));
});

module.exports = {
  getProfile,
  updateProfile,
  submitQuizResponses,
};
