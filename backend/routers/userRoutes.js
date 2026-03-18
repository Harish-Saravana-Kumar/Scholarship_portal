const express = require("express");
const {
    listUsers,
    getUser,
    updateUserRole,
} = require("../controllers/userController");
const { authenticate, authorize } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authenticate, authorize("admin"));

router.get("/", listUsers);
router.get("/:id", getUser);
router.patch("/:id/role", updateUserRole);

module.exports = router;