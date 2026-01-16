const gentoken = require('../config/token');
const usermodel = require('../models/userModel');
const bcrypt = require('bcryptjs');

const SignUp = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existEmail = await usermodel.findOne({ email });
    if (existEmail) {
      return res.status(400).json({ message: "Email already exists" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const hashPW = await bcrypt.hash(password, 10);

    const user = await usermodel.create({
      name,
      email,
      password: hashPW
    });

    const token = await gentoken(user._id); // ✅ FIXED

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 8 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      assistantName: user.assistantName,
      assistantImage: user.assistantImage,
      history: user.history
    });

  } catch (error) {
    res.status(500).json({ message: "Sign up error" });
  }
};

const Login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await usermodel.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Email does not exist" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect password" });
    }
    const token = await gentoken(user._id); 

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: 8 * 24 * 60 * 60 * 1000
    });

    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      assistantName: user.assistantName,
      assistantImage: user.assistantImage,
      history: user.history
    });

  } catch (error) {
    res.status(500).json({ message: "Login error" });
  }
};


const LogOut = (req, res) => {
  res.clearCookie("token");
  res.status(200).json({ message: "Logged out successfully" });
};

module.exports = { SignUp, Login, LogOut };


