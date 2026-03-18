const express = require("express");
const {
  registerStudent,
  loginStudent,
  listStudents,
  getStudentById,
  updateStudent,
} = require("../controllers/authController");
const { authenticate, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/register", registerStudent);
router.post("/login", loginStudent);

router.use(authenticate, authorize("admin"));
router.get("/", listStudents);
router.get("/:id", getStudentById);
router.put("/:id", updateStudent);

module.exports = router;
