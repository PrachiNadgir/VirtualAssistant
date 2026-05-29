const gentoken = require('../config/token');
const usermodel = require('../models/userModel');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const localAuthStore = require('../config/localAuthStore');

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const comparePassword = async (plainPassword, user) => {
  if (!user || !user.password) return false;

  try {
    return await bcrypt.compare(plainPassword, user.password);
  } catch {
    return false;
  }
};

const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 8 * 24 * 60 * 60 * 1000
};

const SignUp = async (req, res) => {
  try {
    const { name } = req.body;
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const useDatabase = mongoose.connection.readyState === 1;
    const [existingDbUser, existingLocalUser] = await Promise.all([
      useDatabase ? usermodel.findOne({ email }) : Promise.resolve(null),
      localAuthStore.findUserByEmail(email),
    ]);

    if (existingDbUser || existingLocalUser) {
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
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const useDatabase = mongoose.connection.readyState === 1;
    const [dbUser, localUser] = await Promise.all([
      useDatabase ? usermodel.findOne({ email }) : Promise.resolve(null),
      localAuthStore.findUserByEmail(email),
    ]);

    const authenticatedUser =
      (await comparePassword(password, dbUser))
        ? dbUser
        : (await comparePassword(password, localUser))
          ? localUser
          : null;

    if (!authenticatedUser) {
      if (!dbUser && !localUser) {
        return res.status(400).json({ message: "Email does not exist" });
      }
      return res.status(400).json({ message: "Incorrect password" });
    }
    const token = await gentoken(authenticatedUser._id); 

    res.cookie("token", token, cookieOptions);

    res.status(200).json({
      _id: authenticatedUser._id,
      name: authenticatedUser.name,
      email: authenticatedUser.email,
      assistantName: authenticatedUser.assistantName,
      assistantImage: authenticatedUser.assistantImage,
      history: authenticatedUser.history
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


