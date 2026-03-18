const express = require("express");
const {
  getProfile,
  updateProfile,
  submitQuizResponses,
} = require("../controllers/profileController");
const { authenticate } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate);
router.get("/", getProfile);
router.put("/", updateProfile);
router.put("/quiz", submitQuizResponses);

module.exports = router;
