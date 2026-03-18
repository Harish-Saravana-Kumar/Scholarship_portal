const Scholarship = require("../models/Scholarship");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { emitEvent } = require("../utils/eventBus");

const asPlainObject = (doc) => (doc?.toObject ? doc.toObject() : doc);

const parseList = (value) => {
  if (!value) return undefined;
  if (Array.isArray(value)) return value;
  return value
    .split(/[,|\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const escapeRegExp = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildRegexArray = (values = []) =>
  values
    .filter(Boolean)
    .map((value) => new RegExp(`^${escapeRegExp(value)}$`, "i"));

const buildScholarshipFilters = (query = {}) => {
  const filter = {};

  if (query.minCGPA) {
    const maxRequiredCgpa = Number(query.minCGPA);
    if (!Number.isNaN(maxRequiredCgpa)) {
      filter["criteria.minCGPA"] = { $lte: maxRequiredCgpa };
    }
  }

  const qualification = parseList(query.qualification || query.qualifications);
  if (qualification && qualification.length) {
    filter["criteria.qualifications"] = { $in: buildRegexArray(qualification) };
  }

  const category = parseList(query.category || query.categories);
  if (category && category.length) {
    filter["criteria.categories"] = { $in: buildRegexArray(category) };
  }

  const major = parseList(query.major || query.majors);
  if (major && major.length) {
    filter["criteria.majorRequired"] = { $in: buildRegexArray(major) };
  }

  const skills = parseList(query.skills);
  if (skills && skills.length) {
    filter["criteria.skills"] = { $all: buildRegexArray(skills) };
  }

  const locations = parseList(query.location || query.locations);
  if (locations && locations.length) {
    filter["criteria.preferredLocations"] = { $in: buildRegexArray(locations) };
  }

  const tags = parseList(query.tags);
  if (tags && tags.length) {
    filter.tags = { $in: buildRegexArray(tags) };
  }

  if (query.search) {
    filter.$text = { $search: query.search };
  }

  return filter;
};

const listScholarships = asyncHandler(async (req, res) => {
  const filter = buildScholarshipFilters(req.query);

  if (!req.query.includeInactive) {
    filter.isActive = true;
  }

  const scholarships = await Scholarship.find(filter)
    .sort({ deadline: 1 })
    .lean();

  res.json(new ApiResponse(200, scholarships));
});

const getScholarship = asyncHandler(async (req, res) => {
  const scholarship = await Scholarship.findById(req.params.id);
  if (!scholarship) {
    throw new ApiError(404, "Scholarship not found");
  }
  res.json(new ApiResponse(200, scholarship));
});

const createScholarship = asyncHandler(async (req, res) => {
  const scholarship = await Scholarship.create(req.body);
  emitEvent("scholarship:created", { scholarship: asPlainObject(scholarship) });
  res.status(201).json(new ApiResponse(201, scholarship, "Scholarship created"));
});

const updateScholarship = asyncHandler(async (req, res) => {
  const scholarship = await Scholarship.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );

  if (!scholarship) {
    throw new ApiError(404, "Scholarship not found");
  }

  emitEvent("scholarship:updated", { scholarship: asPlainObject(scholarship) });
  res.json(new ApiResponse(200, scholarship, "Scholarship updated"));
});

const deleteScholarship = asyncHandler(async (req, res) => {
  const scholarship = await Scholarship.findByIdAndDelete(req.params.id);
  if (!scholarship) {
    throw new ApiError(404, "Scholarship not found");
  }

  emitEvent("scholarship:deleted", { scholarshipId: scholarship._id.toString() });
  res.json(new ApiResponse(200, null, "Scholarship deleted"));
});

module.exports = {
  listScholarships,
  getScholarship,
  createScholarship,
  updateScholarship,
  deleteScholarship,
};
