const gentoken = require('../config/token');
const usermodel = require('../models/userModel');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const localAuthStore = require('../config/localAuthStore');

const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 8 * 24 * 60 * 60 * 1000
};

const SignUp = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const useDatabase = mongoose.connection.readyState === 1;
    const existEmail = useDatabase
      ? await usermodel.findOne({ email })
      : await localAuthStore.findUserByEmail(email);
    if (existEmail) {
      return res.status(400).json({ message: "Email already exists" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = useDatabase
      ? await usermodel.create({
          name,
          email,
          password: await bcrypt.hash(password, 10)
        })
      : await localAuthStore.createUser({ name, email, password });

    const token = await gentoken(user._id); 

    res.cookie("token", token, cookieOptions);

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

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const useDatabase = mongoose.connection.readyState === 1;
    const user = useDatabase
      ? await usermodel.findOne({ email })
      : await localAuthStore.findUserByEmail(email);
    if (!user) {
      return res.status(400).json({ message: "Email does not exist" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect password" });
    }
    const token = await gentoken(user._id); 

    res.cookie("token", token, cookieOptions);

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
  res.clearCookie("token", cookieOptions);
  res.status(200).json({ message: "Logged out successfully" });
};

module.exports = { SignUp, Login, LogOut };


