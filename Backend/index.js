const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const cookieParser = require("cookie-parser");

dotenv.config();
const app = express();
const port = process.env.PORT;

const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes"); 

connectDB();

app.use(
  cors({
    origin: "https://virtual-assistant-ki8z.onrender.com",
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

app.listen(port, () => {
  console.log(`Server is running on ${port}`);
});
