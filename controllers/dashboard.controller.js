import Employee from '../models/Employee.model.js';
import Attendance from '../models/Attendance.model.js';

// @desc    Get dashboard statistics
// @route   GET /api/dashboard/stats
// @access  Public
export const getDashboardStats = async (req, res, next) => {
  try {
    // Get all employees
    const employees = await Employee.find();

    // Get today's date (start and end of day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const endOfToday = new Date(today);
    endOfToday.setHours(23, 59, 59, 999);

    // Get today's attendance
    const todayAttendance = await Attendance.find({
      date: {
        $gte: today,
        $lte: endOfToday,
      },
    }).populate('employeeId', 'employeeId fullName department');

    const presentToday = todayAttendance.filter((att) => att.status === 'Present').length;
    const absentToday = todayAttendance.filter((att) => att.status === 'Absent').length;

    // Department distribution
    const deptCount = {};
    employees.forEach((emp) => {
      deptCount[emp.department] = (deptCount[emp.department] || 0) + 1;
    });
    const departmentDistribution = Object.entries(deptCount).map(([name, value]) => ({
      name,
      value,
    }));

    // Weekly trend (last 7 days)
    const weeklyTrend = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      // Get attendance for this day
      const dayAttendance = await Attendance.find({
        date: {
          $gte: date,
          $lte: endOfDay,
        },
      });

      const presentCount = dayAttendance.filter((att) => att.status === 'Present').length;

      weeklyTrend.push({
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        present: presentCount,
      });
    }

    // Today attendance status
    const todayAttendanceStatus = [
      { name: 'Present', count: presentToday },
      { name: 'Absent', count: absentToday },
    ];

    const stats = {
      totalEmployees: employees.length,
      presentToday,
      absentToday,
      totalDepartments: Object.keys(deptCount).length,
      departmentDistribution,
      weeklyTrend,
      todayAttendanceStatus,
    };

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};
