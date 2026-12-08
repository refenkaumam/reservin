const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const authRoutes = require("./routes/auth.routes");
const serviceRoutes = require("./routes/service.routes");
const reservationRoutes = require("./routes/reservation.routes");
const paymentRoutes = require("./routes/payment.routes");
const categoryRoutes = require("./routes/category.routes");
const ownerRoutes = require("./routes/owner.routes");
const adminRoutes = require("./routes/admin.routes");
const notificationRoutes = require("./routes/notification.routes");

const app = express();

app.use(cors());
app.use(express.json());

// Health check - buat cek server hidup atau tidak
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Reservin API is running." });
});

app.use("/api/auth", authRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/owner", ownerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);

// Handler untuk route API yang tidak ditemukan
app.use("/api", (req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan." });
});

// Serve frontend build (single-server production mode)
const frontendDistPath = path.resolve(__dirname, "../../reservin-frontend/dist");
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
} else {
  app.use((req, res) => {
    res.status(404).json({ message: "Endpoint tidak ditemukan." });
  });
}

module.exports = app;