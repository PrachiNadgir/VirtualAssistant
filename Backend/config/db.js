const mongoose = require("mongoose");
require("dotenv").config();

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error("MONGODB_URI is missing");
    }

    await mongoose.connect(mongoUri);
    console.log("MongoDB Connected");
  } catch (error) {
    console.warn("MongoDB unavailable. Falling back to local JSON storage.");
    // Do not exit the process during development; allow server to run
    // and handle DB unavailability gracefully.
    // Consumers should check mongoose.connection.readyState if needed.
  }
};

module.exports = connectDB;
