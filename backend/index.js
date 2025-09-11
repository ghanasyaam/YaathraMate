const express = require("express");
const admin = require("firebase-admin");
const bodyParser = require("body-parser");

// Load Firebase service account key
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL:
    "https://yatramate-d30c8-default-rtdb.asia-southeast1.firebasedatabase.app",
});


const app = express();
app.use(bodyParser.json());

// Import routes (make sure all are in the same folder structure)
// const alertRoutes = require("./backend/routes/alertRoutes");
// const pricingRoutes = require("./backend/routes/pricingRoutes");
// const watchRoutes = require("./backend/routes/watchRoutes");
// const suggestRoutes = require("./backend/routes/suggestRoutes");

// Import routes 
const alertRoutes = require("./routes/alertRoutes");
const pricingRoutes = require("./routes/pricingRoutes");
const watchRoutes = require("./routes/watchRoutes");
const suggestRoutes = require("./routes/suggestRoutes");


// Register routes
app.use("/api/alerts", alertRoutes);
app.use("/api/prices", pricingRoutes);
app.use("/api/reports", watchRoutes);
app.use("/api/suggestions", suggestRoutes);

// Root endpoint for health check
app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "YaathraMate Backend is running 🚀",
    endpoints: {
      alerts: "/api/alerts",
      prices: "/api/prices",
      reports: "/api/reports",
      suggestions: "/api/suggestions",
    },
  });
});

// Global error handler (optional but recommended)
app.use((req, res) => {
  res.status(404).json({
    status: "error",
    message: "Route not found",
  });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`✅ Server running at http://localhost:${PORT}`)
);
