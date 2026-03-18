const express = require("express");
const {
  registerStudent,
  loginStudent,
  getCurrentUser,
} = require("../controllers/authController");
const { authenticate } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", registerStudent);
router.post("/login", loginStudent);
router.get("/me", authenticate, getCurrentUser);

module.exports = router;
