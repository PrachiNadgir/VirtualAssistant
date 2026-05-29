const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");

dotenv.config();
const app = express();
const port = process.env.PORT || 3000;

const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes"); 
const jarvisRoutes = require("./routes/jarvisRoutes");

connectDB();

const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://virtualassistant-3674.onrender.com"
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      const isLocalDevOrigin = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || "");

      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("HI");
});

app.use("/api/auth", authRoutes); 
app.use("/api/user", userRoutes);
app.use("/api/jarvis", jarvisRoutes);

app.listen(port, () => {
  console.log(`Server is running on ${port}`);
});
