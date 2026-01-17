import dotenv from "dotenv";
dotenv.config();
import connectToMongo from "./database/db.js";
import express from "express";
import cors from "cors";

// Import routes
import employeeRoutes from "./routes/employee.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

// Import error middleware
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();
const port = process.env.PORT || 5000;

// Connect to MongoDB
connectToMongo();

// Middleware
app.use(express.json());
app.use(cors());

// Routes
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "HRMS Lite Backend API",
    version: "1.0.0",
  });
});

// API routes
app.use("/api/employees", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/dashboard", dashboardRoutes);

// 404 handler (must be before error handler)
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

app.listen(port, () => {
  console.log(`🚀 HRMS Lite Backend API listening at http://localhost:${port}`);
  console.log(`📊 Dashboard: http://localhost:${port}/api/dashboard/stats`);
  console.log(`👥 Employees: http://localhost:${port}/api/employees`);
  console.log(`📅 Attendance: http://localhost:${port}/api/attendance`);
});
