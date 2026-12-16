require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const noteRoutes = require("./routes/noteRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors({ origin: true }));
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "StudyNote API" });
});
app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.use((err, _req, res, _next) => {
  console.error("StudyNote API error:", err.message);
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large. Remove some screenshots and try again." });
  }
  return res.status(500).json({ message: "Internal server error" });
});

async function start() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Add it to backend/.env using backend/.env.example.");
    process.exit(1);
  }
  await connectDB();
  app.listen(PORT, () => console.log(`StudyNote API running at http://localhost:${PORT}`));
}
start().catch((error) => {
  console.error("Could not start StudyNote API:", error.message);
  process.exit(1);
});
