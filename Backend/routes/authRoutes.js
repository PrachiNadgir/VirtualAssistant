const express = require('express');
const { SignUp, Login, LogOut } = require('../controllers/authController');
const router = express.Router();

router.post("/signup",SignUp)
router.post("/login",Login)
router.get("/logout",LogOut)



module.exports = router