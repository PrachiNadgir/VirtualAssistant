const express = require("express");
const { SignUp, Login, LogOut } = require("../controllers/authController");
const asyncHandler = require("../middlewares/asyncHandler");

const router = express.Router();

router.post("/signup", asyncHandler(SignUp));
router.post("/login", asyncHandler(Login));
router.get("/logout", LogOut);

module.exports = router;