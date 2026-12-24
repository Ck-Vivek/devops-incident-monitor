const express = require("express");
const pool = require("./config/database");
const authRoutes = require("./routes/auth.routes");
const authenticateToken = require("./middleware/auth.middleware");
const serviceRoutes = require("./routes/service.router");
const incidentRoutes = require("./routes/incident.routes");
const { startUptimeWorker } = require("./workers/uptime.worker");
const {
  metricsMiddleware,
  register,
} = require("./middleware/metrics.middleware");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(metricsMiddleware);

app.get("/metrics", async (req, res) => {
  try {
    res.set("Content-Type", register.contentType);
    res.end(await register.metrics());
  } catch (err) {
    res.status(500).end(err.message);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/incidents", incidentRoutes);

// Database connection check
pool.query("SELECT NOW()", (error, result) => {
  if (error) {
    console.error("Database connection failed:", error);
  } else {
    console.log("Database connected successfully:", result.rows[0]);
  }
});

app.get("/api/protected", authenticateToken, (req, res) => {
  res.status(200).json({
    message: "You accessed a protected route",
    user: req.user,
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Server is healthy",
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  startUptimeWorker();
});
