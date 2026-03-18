const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const asyncHandler = require("../utils/asyncHandler");

const buildProfile = (payload = {}) => ({
  cgpa: typeof payload.cgpa === "number" ? payload.cgpa : null,
  gender: payload.gender || "prefer-not-to-say",
  qualification: payload.qualification || payload.degree || "UG",
  major: payload.major || payload.department || null,
  department: payload.department || null,
  incomeCategory: payload.incomeCategory || payload.category || "unknown",
  skills: Array.isArray(payload.skills)
    ? payload.skills
    : payload.skills?.split?.(",").map((skill) => skill.trim()).filter(Boolean) || [],
  interests: Array.isArray(payload.interests)
    ? payload.interests
    : payload.interests?.split?.(",").map((interest) => interest.trim()).filter(Boolean) || [],
  preferredLocations: Array.isArray(payload.preferredLocations)
    ? payload.preferredLocations
    : payload.preferredLocations?.split?.(",").map((loc) => loc.trim()).filter(Boolean) || [],
  quizCompleted: Boolean(payload.quizCompleted),
  lastUpdatedAt: new Date(),
});

const registerStudent = asyncHandler(async (req, res) => {
  const { name, email, password, profile } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, "Name, email, and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const profileData = buildProfile(profile || req.body);
  const onboardingStatus = profileData.quizCompleted
    ? "quiz-complete"
    : "quiz-pending";

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: "student",
    onboardingStatus,
    profile: profileData,
  });

  const token = user.generateAuthToken();
  res
    .status(201)
    .json(new ApiResponse(201, { user, token }, "Account created successfully"));
});

const loginStudent = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user) {
    throw new ApiError(400, "Invalid credentials");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  const token = user.generateAuthToken();
  res.json(new ApiResponse(200, { user: user.toJSON(), token }, "Login successful"));
});

const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  res.json(new ApiResponse(200, user, "Fetched current user"));
});

const listStudents = asyncHandler(async (req, res) => {
  const users = await User.find({ role: "student" });
  res.json(new ApiResponse(200, users));
});

const getStudentById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, "Student not found");
  }
  res.json(new ApiResponse(200, user));
});

const updateStudent = asyncHandler(async (req, res) => {
  const updatePayload = {};

  if (req.body.name) {
    updatePayload.name = req.body.name;
  }

  if (req.body.onboardingStatus) {
    updatePayload.onboardingStatus = req.body.onboardingStatus;
  }

  if (req.body.profile) {
    Object.entries(req.body.profile).forEach(([key, value]) => {
      updatePayload[`profile.${key}`] = value;
    });
  }

  if (!Object.keys(updatePayload).length) {
    throw new ApiError(400, "No valid fields supplied for update");
  }

  const user = await User.findByIdAndUpdate(req.params.id, updatePayload, {
    new: true,
  });

  if (!user) {
    throw new ApiError(404, "Student not found");
  }

  res.json(new ApiResponse(200, user, "Profile updated"));
});

module.exports = {
  registerStudent,
  loginStudent,
  getCurrentUser,
  listStudents,
  getStudentById,
  updateStudent,
};
