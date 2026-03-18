const Scholarship = require("../models/Scholarship");
const Course = require("../models/Course");
const RecommendationSnapshot = require("../models/RecommendationSnapshot");

const DAYS_MS = 1000 * 60 * 60 * 24;

const normalizeList = (value = []) => (Array.isArray(value) ? value : []);

const computeOverlapScore = (userList = [], targetList = []) => {
  if (!userList.length || !targetList.length) return 0;
  const overlap = userList.filter((item) => targetList.includes(item));
  return overlap.length / Math.min(userList.length, targetList.length);
};

const computeDeadlineScore = (deadline) => {
  if (!deadline) return 0;
  const daysLeft = Math.round((deadline.getTime() - Date.now()) / DAYS_MS);
  if (daysLeft < 0) return -1;
  if (daysLeft === 0) return 1;
  return Math.max(0, (30 - daysLeft) / 30);
};

const computeScholarshipScore = (scholarship, profile) => {
  let score = 0;
  const criteria = scholarship.criteria || {};

  if (typeof profile.cgpa === "number" && typeof criteria.minCGPA === "number") {
    const diff = profile.cgpa - criteria.minCGPA;
    score += diff >= 0 ? 0.4 : -1;
  }

  score += computeOverlapScore(normalizeList(profile.skills), normalizeList(criteria.skills)) * 0.3;
  score += computeOverlapScore(normalizeList(profile.interests), normalizeList(scholarship.tags)) * 0.15;
  score += computeOverlapScore(normalizeList(profile.preferredLocations), normalizeList(criteria.preferredLocations)) * 0.1;
  score += computeDeadlineScore(scholarship.deadline) * 0.2;

  return Number(score.toFixed(3));
};

const computeCourseScore = (course, profile) => {
  let score = 0;
  score += computeOverlapScore(normalizeList(profile.skills), normalizeList(course.skillsRequired)) * 0.5;
  score += computeOverlapScore(normalizeList(profile.interests), normalizeList(course.tags)) * 0.3;
  score += course.degreeLevel && profile.qualification === course.degreeLevel ? 0.2 : 0;
  return Number(score.toFixed(3));
};

const buildBaseFiltersFromProfile = (profile = {}) => {
  const filter = { isActive: true };

  if (typeof profile.cgpa === "number") {
    filter["criteria.minCGPA"] = { $lte: profile.cgpa + 0.5 };
  }

  if (profile.major) {
    filter["criteria.majorRequired"] = { $in: [profile.major] };
  }

  if (profile.qualification) {
    filter["criteria.qualifications"] = { $in: [profile.qualification] };
  }

  return filter;
};

const mergeFilters = (base = {}, additions = {}) => {
  const merged = { ...base };
  Object.entries(additions || {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    merged[key] = value;
  });
  return merged;
};

const parseList = (value) => {
  if (!value) return undefined;
  if (Array.isArray(value)) return value;
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const buildManualFilters = (query = {}) => {
  const filter = {};

  if (query.minCGPA) {
    filter["criteria.minCGPA"] = { $lte: Number(query.minCGPA) };
  }

  const qualifications = parseList(query.qualification);
  if (qualifications && qualifications.length) {
    filter["criteria.qualifications"] = { $in: qualifications };
  }

  const categories = parseList(query.category);
  if (categories && categories.length) {
    filter["criteria.categories"] = { $in: categories };
  }

  const skills = parseList(query.skills);
  if (skills && skills.length) {
    filter["criteria.skills"] = { $all: skills };
  }

  return filter;
};

const getScholarshipRecommendations = async (profile, query = {}, limit = 6) => {
  const base = buildBaseFiltersFromProfile(profile);
  const manual = buildManualFilters(query);
  const filter = mergeFilters(base, manual);

  const scholarships = await Scholarship.find(filter)
    .sort({ deadline: 1 })
    .limit(limit * 3)
    .lean();

  const scored = scholarships
    .map((scholarship) => ({
      ...scholarship,
      matchScore: computeScholarshipScore(scholarship, profile),
    }))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);

  return scored;
};

const getCourseRecommendations = async (profile, query = {}, limit = 4) => {
  const filter = {};
  const skills = parseList(query.skills);
  if (skills && skills.length) {
    filter.skillsRequired = { $all: skills };
  }

  if (profile.qualification) {
    filter.degreeLevel = profile.qualification;
  }

  const courses = await Course.find(filter).limit(limit * 2).lean();

  return courses
    .map((course) => ({
      ...course,
      matchScore: computeCourseScore(course, profile),
    }))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
};

const buildRecommendationPayload = async ({
  userId,
  profile,
  query,
  limit,
  skipSnapshot = false,
}) => {
  const scholarships = await getScholarshipRecommendations(profile, query, limit);
  const courses = await getCourseRecommendations(profile, query);

  let snapshot;
  if (!skipSnapshot) {
    snapshot = await RecommendationSnapshot.create({
      user: userId,
      scholarships: scholarships.map((item) => item._id),
      courses: courses.map((item) => item._id),
      metadata: {
        filtersApplied: query,
        engineVersion: "v1.0",
      },
    });
  }

  return {
    snapshotId: snapshot?._id || null,
    scholarships,
    courses,
  };
};

const summarizeWithOpenAI = async ({ profile, scholarships, courses }) => {
  if (!process.env.OPENAI_API_KEY) {
    return {
      summary:
        "AI summary is unavailable because OPENAI_API_KEY is not configured. Displaying standard recommendations only.",
    };
  }

  const limitedScholarships = scholarships.slice(0, 3).map((item) => ({
    title: item.title,
    provider: item.provider,
    minCGPA: item.criteria?.minCGPA,
    deadline: item.deadline,
  }));

  const limitedCourses = courses.slice(0, 2).map((item) => ({
    title: item.title,
    provider: item.provider,
    skillsRequired: item.skillsRequired,
  }));

  const prompt = `You are a helpful mentor. Based on the following student profile and opportunities, provide concise guidance with 3 bullets detailing why each opportunity is a good fit and one actionable next step.\n\nProfile: ${JSON.stringify(
    profile
  )}\nScholarships: ${JSON.stringify(limitedScholarships)}\nCourses: ${JSON.stringify(
    limitedCourses
  )}`;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You recommend scholarships and courses in a friendly, encouraging tone. Keep responses under 180 words.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
    }),
  });

  if (!response.ok) {
    return {
      summary:
        "Unable to retrieve AI insights at the moment. Please review the recommended scholarships manually.",
    };
  }

  const data = await response.json();
  const summary = data.choices?.[0]?.message?.content;

  return {
    summary,
  };
};

module.exports = {
  buildRecommendationPayload,
  summarizeWithOpenAI,
};
