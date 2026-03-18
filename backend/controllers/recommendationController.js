const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");
const {
  buildRecommendationPayload,
  summarizeWithOpenAI,
} = require("../services/recommendationService");

const ensureProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User profile not found");
  }
  return user;
};

const getPersonalizedRecommendations = asyncHandler(async (req, res) => {
  const user = req.currentUserDocument || (await ensureProfile(req.user.id));
  const limit = Number(req.query.limit) || 6;

  const payload = await buildRecommendationPayload({
    userId: user._id,
    profile: user.profile || {},
    query: req.query,
    limit,
  });

  res.json(
    new ApiResponse(200, { ...payload, profile: user.profile }, "Recommendations ready")
  );
});

const getAiInsights = asyncHandler(async (req, res) => {
  const user = req.currentUserDocument || (await ensureProfile(req.user.id));
  const payload = await buildRecommendationPayload({
    userId: user._id,
    profile: user.profile || {},
    query: req.query,
    limit: 3,
    skipSnapshot: true,
  });

  const summary = await summarizeWithOpenAI({
    profile: user.profile,
    scholarships: payload.scholarships,
    courses: payload.courses,
  });

  res.json(new ApiResponse(200, { summary, snapshotId: payload.snapshotId }));
});

module.exports = {
  getPersonalizedRecommendations,
  getAiInsights,
};
