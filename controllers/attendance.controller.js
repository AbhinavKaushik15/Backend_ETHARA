import Attendance from '../models/Attendance.model.js';
import Employee from '../models/Employee.model.js';

// Helper function to transform attendance data for frontend
const transformAttendance = (attendance) => {
  if (!attendance) return null;
  const attObj = attendance.toObject ? attendance.toObject() : attendance;
  
  // If attendance is populated with employee data
  if (attObj.employeeId && typeof attObj.employeeId === 'object') {
    return {
      id: attObj._id.toString(),
      employeeId: attObj.employeeId.employeeId || attObj.employeeId._id.toString(),
      employeeName: attObj.employeeId.fullName,
      employeeDepartment: attObj.employeeId.department,
      date: attObj.date,
      status: attObj.status,
    };
  }
  
  // If employeeId is just an ObjectId string
  return {
    id: attObj._id.toString(),
    employeeId: attObj.employeeId.toString(),
    date: attObj.date,
    status: attObj.status,
  };
};

// @desc    Get all attendance records (optionally filtered by date)
// @route   GET /api/attendance
// @access  Public
export const getAllAttendance = async (req, res, next) => {
  try {
    const { date } = req.query;
    
    // Build query
    const query = {};
    if (date) {
      // Parse date and set to start of day
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      
      // Set to end of day
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      
      query.date = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
    }

    // Populate employee data for easier frontend use
    const attendanceRecords = await Attendance.find(query)
      .populate('employeeId', 'employeeId fullName department email')
      .sort({ date: -1, createdAt: -1 });

    // Transform to match frontend expectations
    const transformedRecords = attendanceRecords.map((record) => {
      const attObj = record.toObject();
      return {
        id: attObj._id.toString(),
        employeeId: attObj.employeeId.employeeId, // Use employeeId string from employee
        date: attObj.date.toISOString().split('T')[0], // Format as YYYY-MM-DD
        status: attObj.status,
      };
    });

    res.status(200).json({
      success: true,
      data: transformedRecords,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get attendance by employee ID (frontend uses employeeId string like "EMP001")
// @route   GET /api/attendance/:employeeId
// @access  Public
export const getAttendanceByEmployeeId = async (req, res, next) => {
  try {
    const { employeeId } = req.params;

    // First find the employee by employeeId string
    const employee = await Employee.findOne({ employeeId });
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }

    // Get attendance records for this employee
    const attendanceRecords = await Attendance.find({ employeeId: employee._id })
      .sort({ date: -1 });

    // Transform to match frontend expectations
    const transformedRecords = attendanceRecords.map((record) => {
      const attObj = record.toObject();
      return {
        id: attObj._id.toString(),
        employeeId: employeeId, // Use the string employeeId from params
        date: attObj.date.toISOString().split('T')[0], // Format as YYYY-MM-DD
        status: attObj.status,
      };
    });

    res.status(200).json({
      success: true,
      data: transformedRecords,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mark attendance
// @route   POST /api/attendance
// @access  Public
export const markAttendance = async (req, res, next) => {
  try {
    const { employeeId, date, status } = req.body;

    // Validate required fields
    if (!employeeId || !date || !status) {
      return res.status(400).json({
        success: false,
        message: 'Employee ID, date, and status are required',
      });
    }

    // Validate status
    if (!['Present', 'Absent'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "Present" or "Absent"',
      });
    }

    // Find employee by employeeId string (frontend sends "EMP001" format)
    const employee = await Employee.findOne({ employeeId });
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }

    // Parse and normalize date to start of day
    const attendanceDate = new Date(date);
    attendanceDate.setHours(0, 0, 0, 0);

    // Check if attendance already exists for this date
    let existingAttendance = await Attendance.findOne({
      employeeId: employee._id,
      date: attendanceDate,
    });

    let attendance;

    if (existingAttendance) {
      // Update existing attendance
      existingAttendance.status = status;
      attendance = await existingAttendance.save();
    } else {
      // Create new attendance record
      attendance = await Attendance.create({
        employeeId: employee._id,
        date: attendanceDate,
        status,
      });
    }

    // Transform response for frontend
    const transformedAttendance = {
      id: attendance._id.toString(),
      employeeId: employeeId, // Return the string employeeId
      date: attendance.date.toISOString().split('T')[0], // Format as YYYY-MM-DD
      status: attendance.status,
    };

    res.status(201).json({
      success: true,
      data: transformedAttendance,
    });
  } catch (error) {
    // Handle duplicate attendance (same employee, same date)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Attendance already marked for this date',
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', '),
      });
    }

    next(error);
  }
};
