import Employee from '../models/Employee.model.js';

// Helper function to transform employee data for frontend (employeeId -> id, fullName -> name)
const transformEmployee = (employee) => {
  if (!employee) return null;
  const employeeObj = employee.toObject ? employee.toObject() : employee;
  return {
    id: employeeObj.employeeId,
    name: employeeObj.fullName,
    email: employeeObj.email,
    department: employeeObj.department,
    createdAt: employeeObj.createdAt,
  };
};

// @desc    Get all employees
// @route   GET /api/employees
// @access  Public
export const getAllEmployees = async (req, res, next) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    const transformedEmployees = employees.map(transformEmployee);

    res.status(200).json({
      success: true,
      data: transformedEmployees,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get employee by ID
// @route   GET /api/employees/:id
// @access  Public
export const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;
    // Frontend uses 'id' which is actually 'employeeId' in DB
    const employee = await Employee.findOne({ employeeId: id });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }

    res.status(200).json({
      success: true,
      data: transformEmployee(employee),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new employee
// @route   POST /api/employees
// @access  Public
export const createEmployee = async (req, res, next) => {
  try {
    const { name, email, department } = req.body;

    // Validate required fields
    if (!name || !email || !department) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and department are required',
      });
    }

    // Check if email already exists
    const existingEmail = await Employee.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    // Generate employeeId (EMP001, EMP002, etc.)
    const lastEmployee = await Employee.findOne().sort({ employeeId: -1 });
    let employeeId;
    if (lastEmployee && lastEmployee.employeeId) {
      const lastNumber = parseInt(lastEmployee.employeeId.replace('EMP', '')) || 0;
      employeeId = `EMP${String(lastNumber + 1).padStart(3, '0')}`;
    } else {
      employeeId = 'EMP001';
    }

    // Create employee with DB field names
    const employee = await Employee.create({
      employeeId,
      fullName: name,
      email: email.toLowerCase(),
      department,
    });

    res.status(201).json({
      success: true,
      data: transformEmployee(employee),
    });
  } catch (error) {
    // Handle duplicate employeeId
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Employee ID already exists',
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

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Public
export const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, department } = req.body;

    // Build update object
    const updateData = {};
    if (name) updateData.fullName = name;
    if (email) updateData.email = email.toLowerCase();
    if (department) updateData.department = department;

    // Check if email already exists (excluding current employee)
    if (email) {
      const existingEmail = await Employee.findOne({
        email: email.toLowerCase(),
        employeeId: { $ne: id },
      });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: 'Email already exists',
        });
      }
    }

    // Find and update employee
    const employee = await Employee.findOneAndUpdate(
      { employeeId: id },
      updateData,
      { new: true, runValidators: true }
    );

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }

    res.status(200).json({
      success: true,
      data: transformEmployee(employee),
    });
  } catch (error) {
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

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Public
export const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findOneAndDelete({ employeeId: id });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Employee deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};
