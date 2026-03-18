const express = require("express");
const {
  getPersonalizedRecommendations,
  getAiInsights,
} = require("../controllers/recommendationController");
const { authenticate } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate);
router.get("/personalized", getPersonalizedRecommendations);
router.get("/ai", getAiInsights);

module.exports = router;
