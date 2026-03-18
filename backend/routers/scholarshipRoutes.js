const express = require("express");
const {
  listScholarships,
  getScholarship,
  createScholarship,
  updateScholarship,
  deleteScholarship,
} = require("../controllers/scholarshipController");
const { authenticate, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", listScholarships);
router.get("/:id", getScholarship);
router.post("/", authenticate, authorize("admin"), createScholarship);
router.put("/:id", authenticate, authorize("admin"), updateScholarship);
router.delete("/:id", authenticate, authorize("admin"), deleteScholarship);

module.exports = router;
