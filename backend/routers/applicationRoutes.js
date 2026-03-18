const express = require("express");
const {
    submitApplication,
    listApplicationsForStudent,
    getApplicationById,
    updateApplicationStatus,
    getSummaryByScholarship,
    listAllApplications,
} = require("../controllers/applicationController");
const { authenticate, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate);

router.get("/", authorize("admin"), listAllApplications);
router.post("/apply", authorize("student"), submitApplication);
router.get(
    "/student/:studentId",
    authorize("student", "admin"),
    listApplicationsForStudent
);
router.get(
    "/summary/by-scholarship",
    authorize("student", "admin"),
    getSummaryByScholarship
);
router.get("/:id", authorize("student", "admin"), getApplicationById);
router.put(
    "/:id/status",
    authorize("admin"),
    updateApplicationStatus
);

module.exports = router;
