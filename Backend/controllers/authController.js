const gentoken = require("../config/token");
const usermodel = require("../models/userModel");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const localAuthStore = require("../config/localAuthStore");
const ApiError = require("../utils/ApiError");
const logger = require("../utils/logger");

const cookieOptions = {
  httpOnly: true,
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 8 * 24 * 60 * 60 * 1000,
};

const useDatabase = () => mongoose.connection.readyState === 1;

const normalizeEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");
const normalizeName = (name) => (typeof name === "string" ? name.trim() : "");

const sanitizeUser = (user) => {
  const plainUser = typeof user?.toObject === "function" ? user.toObject() : { ...user };
  delete plainUser.password;
  return plainUser;
};

const findUserByEmail = async (email) => {
  logger.info("Auth DB lookup started", { email, useDatabase: useDatabase() });
  const dbUser = useDatabase() ? await usermodel.findOne({ email }) : null;
  const user = dbUser || await localAuthStore.findUserByEmail(email);
  logger.info("Auth DB lookup completed", { email, found: Boolean(user), source: dbUser ? "mongodb" : user ? "local-store" : "none" });
  return user;
};

const SignUp = async (req, res) => {
  logger.info("Signup controller started", { body: req.body });

  const name = normalizeName(req.body?.name);
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  logger.info("Signup validation started", { hasName: Boolean(name), hasEmail: Boolean(email), hasPassword: Boolean(password) });
  if (!name || !email || !password) {
    throw new ApiError(400, "All fields are required", "name, email, and password are required");
  }

  if (typeof password !== "string" || password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters", "password must be a string with at least 6 characters");
  }

  const existEmail = await findUserByEmail(email);
  if (existEmail) {
    throw new ApiError(400, "Email already exists", `Account already exists for ${email}`);
  }

  logger.info("Signup create user started", { email, source: useDatabase() ? "mongodb" : "local-store" });
  const user = useDatabase()
    ? await usermodel.create({ name, email, password: await bcrypt.hash(password, 10) })
    : await localAuthStore.createUser({ name, email, password });
  logger.info("Signup create user completed", { userId: user._id, email });

  const token = await gentoken(user._id);
  if (!token) {
    throw new ApiError(500, "JWT token generation failed", "JWT_SECRET may be missing or invalid");
  }

  res.cookie("token", token, cookieOptions);
  const payload = sanitizeUser(user);
  logger.info("Signup response sent", { userId: payload._id, email: payload.email });
  return res.status(201).json(payload);
};

const Login = async (req, res) => {
  logger.info("Login controller started", { body: req.body });

  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;

  logger.info("Login validation started", { hasEmail: Boolean(email), hasPassword: Boolean(password) });
  if (!email || !password) {
    throw new ApiError(400, "Email and password are required", "email and password are required");
  }

  const user = await findUserByEmail(email);
  if (!user) {
    throw new ApiError(400, "Email does not exist", `No account found for ${email}`);
  }

  logger.info("Password verification started", { userId: user._id, email });
  const isMatch = await bcrypt.compare(password, user.password || "");
  logger.info("Password verification completed", { userId: user._id, matched: isMatch });
  if (!isMatch) {
    throw new ApiError(400, "Incorrect password", "The password does not match this account");
  }

  const token = await gentoken(user._id);
  if (!token) {
    throw new ApiError(500, "JWT token generation failed", "JWT_SECRET may be missing or invalid");
  }

  res.cookie("token", token, cookieOptions);
  const payload = sanitizeUser(user);
  logger.info("Login response sent", { userId: payload._id, email: payload.email });
  return res.status(200).json(payload);
};

const LogOut = (req, res) => {
  logger.info("Logout controller started");
  res.clearCookie("token", cookieOptions);
  return res.status(200).json({ success: true, message: "Logged out successfully", timestamp: new Date().toISOString() });
};

module.exports = { SignUp, Login, LogOut };