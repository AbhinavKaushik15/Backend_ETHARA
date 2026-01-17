import express from 'express';
import {
  getAllAttendance,
  getAttendanceByEmployeeId,
  markAttendance,
} from '../controllers/attendance.controller.js';

const router = express.Router();

// Attendance routes
router.get('/', getAllAttendance);
router.get('/:employeeId', getAttendanceByEmployeeId);
router.post('/', markAttendance);

export default router;
