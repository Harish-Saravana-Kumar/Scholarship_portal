const Course = require("../models/Course");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const parseList = (value) => {
  if (!value) return undefined;
  if (Array.isArray(value)) return value;
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const listCourses = asyncHandler(async (req, res) => {
  const filter = {};

  const skills = parseList(req.query.skills);
  if (skills && skills.length) {
    filter.skillsRequired = { $all: skills };
  }

  const category = parseList(req.query.category);
  if (category && category.length) {
    filter.category = { $in: category };
  }

  const degreeLevel = parseList(req.query.degreeLevel);
  if (degreeLevel && degreeLevel.length) {
    filter.degreeLevel = { $in: degreeLevel };
  }

  const courses = await Course.find(filter).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, courses));
});

const createCourse = asyncHandler(async (req, res) => {
  const course = await Course.create(req.body);
  res.status(201).json(new ApiResponse(201, course, "Course created"));
});

const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });

  if (!course) {
    throw new ApiError(404, "Course not found");
  }

  res.json(new ApiResponse(200, course));
});

const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) {
    throw new ApiError(404, "Course not found");
  }
  res.json(new ApiResponse(200, null, "Course deleted"));
});

module.exports = {
  listCourses,
  createCourse,
  updateCourse,
  deleteCourse,
};
