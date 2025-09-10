import Salon from '../models/Salon.js';
import Staff from '../models/Staff.js';
import Service from '../models/Service.js';
import Appointment from '../models/Appointment.js';
import jwt from 'jsonwebtoken';
import { 
  successResponse, 
  errorResponse, 
  paginatedResponse,
  notFoundResponse,
  asyncHandler 
} from '../utils/responses.js';

// Helper to sign JWT
const signToken = (id) => {
  // Use 'type' to align with middleware checks (requireSalonOwner expects req.user.type === 'salon')
  return jwt.sign({ id, type: 'salon' }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// Salon owner registration
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return errorResponse(res, 'Passwords do not match', 400);
  }

  // Check if user already exists
  const User = (await import('../models/User.js')).default;
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return errorResponse(res, 'Email already in use', 400);
  }

  const existingSalon = await Salon.findOne({ email });
  if (existingSalon) {
    return errorResponse(res, 'Email already in use', 400);
  }

  // Create User record first
  const newUser = await User.create({
    name,
    email,
    password,
    type: 'salon',
    setupCompleted: false
  });

  // Create Salon record
  const newSalon = await Salon.create({ name, email, password });

  const token = signToken(newUser._id);

  res.status(201).json({
    success: true,
    message: 'Salon registered successfully',
    token,
    user: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      type: newUser.type,
      setupCompleted: newUser.setupCompleted,
    },
    salon: {
      id: newSalon._id,
      name: newSalon.name,
      email: newSalon.email,
    },
  });
});

// Update additional salon details
export const updateDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { phone, gender, address, experience, salonName, salonAddress, licenseNumber } = req.body;

  const salon = await Salon.findById(id);

  if (!salon) {
    return notFoundResponse(res, 'Salon');
  }

  salon.phone = phone;
  salon.gender = gender;
  salon.address = address;
  salon.experience = experience;
  salon.salonName = salonName;
  salon.salonAddress = salonAddress;
  salon.licenseNumber = licenseNumber;
  salon.setupCompleted = true;

  await salon.save();

  successResponse(res, salon, 'Details updated successfully');
});

// Complete salon setup
export const setupSalon = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  let {
    salonName,
    salonAddress,
    contactNumber,
    businessHours,
    description,
    services
  } = req.body;

  // Parse JSON strings coming from multipart/form-data
  try {
    if (typeof salonAddress === 'string') {
      salonAddress = JSON.parse(salonAddress);
    }
  } catch (e) {
    return errorResponse(res, 'Invalid salonAddress format. Must be JSON.', 400);
  }
  try {
    if (typeof businessHours === 'string') {
      businessHours = JSON.parse(businessHours);
    }
  } catch (e) {
    return errorResponse(res, 'Invalid businessHours format. Must be JSON.', 400);
  }

  // Get user record
  const User = (await import('../models/User.js')).default;
  const user = await User.findById(userId);
  if (!user || user.type !== 'salon') {
    return notFoundResponse(res, 'Salon user');
  }

  // Find salon profile
  let salon = await Salon.findOne({ email: user.email });
  if (!salon) {
    return errorResponse(res, 'Salon profile not found', 404);
  }

  // Update salon information
  salon.salonName = salonName;
  salon.salonAddress = salonAddress;
  salon.contactNumber = contactNumber;
  salon.businessHours = businessHours; // { openTime, closeTime, workingDays: [] }
  salon.description = description;
  salon.setupCompleted = true;

  await salon.save();

  // Update user setup status
  user.setupCompleted = true;
  await user.save();

  // Return both salon and updated user info
  const responseData = {
    salon,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      type: user.type,
      setupCompleted: user.setupCompleted,
    }
  };

  return successResponse(res, responseData, 'Salon setup completed successfully');
});

// Get salon dashboard data
export const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  console.log('getDashboard called for userId:', userId);
  console.log('req.user:', req.user);

  // Get user record to find salon
  const User = (await import('../models/User.js')).default;
  const user = await User.findById(userId);
  console.log('User found:', user ? { id: user._id, email: user.email, type: user.type, setupCompleted: user.setupCompleted } : 'null');
  
  if (!user) {
    console.log('User not found with ID:', userId);
    return notFoundResponse(res, 'Salon user');
  }
  
  if (user.type !== 'salon') {
    console.log('User type mismatch. Expected: salon, Found:', user.type);
    return errorResponse(res, 'Access denied: Only salon owners can access dashboard', 403);
  }

  // Find salon by email
  const salon = await Salon.findOne({ email: user.email });
  console.log('Salon found:', salon ? { id: salon._id, email: salon.email, setupCompleted: salon.setupCompleted } : 'null');
  
  if (!salon) {
    console.log('Salon profile not found for email:', user.email);
    return notFoundResponse(res, 'Salon profile');
  }

  const salonId = salon._id;

  const [
    salonInfo,
    totalStaff,
    totalServices,
    totalAppointments,
    pendingAppointments,
    todayAppointments,
    monthlyRevenue
  ] = await Promise.all([
    Salon.findById(salonId).populate('staff').populate('services').lean(),
    Staff.countDocuments({ assignedSalon: salonId, isActive: true }),
    Service.countDocuments({ salonId, isActive: true }),
    Appointment.countDocuments({ salonId }),
    Appointment.countDocuments({ salonId, status: 'Pending' }),
    Appointment.countDocuments({ 
      salonId, 
      appointmentDate: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lt: new Date(new Date().setHours(23, 59, 59, 999))
      }
    }),
    Appointment.aggregate([
      { 
        $match: { 
          salonId: salonId,
          status: 'Completed',
          createdAt: {
            $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        }
      },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } }
    ])
  ]);

  // If salonInfo is not found, it's a critical error.
  if (!salonInfo) {
    return notFoundResponse(res, 'Salon information');
  }

  const revenue = monthlyRevenue.length > 0 ? monthlyRevenue[0].total : 0;

  // Ensure a complete object is always returned
  return successResponse(res, {
    salonInfo,
    statistics: {
      totalStaff: totalStaff || 0,
      totalServices: totalServices || 0,
      totalAppointments: totalAppointments || 0,
      pendingAppointments: pendingAppointments || 0,
      todayAppointments: todayAppointments || 0,
      monthlyRevenue: revenue || 0
    }
  }, 'Dashboard data retrieved successfully');
});

// Get salon dashboard data by explicit salonId param, ensuring ownership
export const getDashboardById = asyncHandler(async (req, res) => {
  const paramSalonId = req.params.salonId;
  const userId = req.user.id;

  const User = (await import('../models/User.js')).default;
  const user = await User.findById(userId);
  if (!user || user.type !== 'salon') {
    return notFoundResponse(res, 'Salon user');
  }

  // Ensure the salon exists and belongs to this user (match by email)
  const salon = await Salon.findById(paramSalonId);
  if (!salon) {
    return notFoundResponse(res, 'Salon profile');
  }
  if (salon.email !== user.email) {
    return errorResponse(res, 'Access denied to this salon dashboard', 403);
  }

  const salonId = salon._id;

  const [
    salonInfo,
    totalStaff,
    totalServices,
    totalAppointments,
    pendingAppointments,
    todayAppointments,
    monthlyRevenue
  ] = await Promise.all([
    Salon.findById(salonId).populate('staff').populate('services').lean(),
    Staff.countDocuments({ assignedSalon: salonId, isActive: true }),
    Service.countDocuments({ salonId, isActive: true }),
    Appointment.countDocuments({ salonId }),
    Appointment.countDocuments({ salonId, status: 'Pending' }),
    Appointment.countDocuments({ 
      salonId, 
      appointmentDate: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lt: new Date(new Date().setHours(23, 59, 59, 999))
      }
    }),
    Appointment.aggregate([
      { 
        $match: { 
          salonId: salonId,
          status: 'Completed',
          createdAt: {
            $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        }
      },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } }
    ])
  ]);

  if (!salonInfo) {
    return notFoundResponse(res, 'Salon information');
  }

  const revenue = monthlyRevenue.length > 0 ? monthlyRevenue[0].total : 0;

  return successResponse(res, {
    salonInfo,
    statistics: {
      totalStaff: totalStaff || 0,
      totalServices: totalServices || 0,
      totalAppointments: totalAppointments || 0,
      pendingAppointments: pendingAppointments || 0,
      todayAppointments: todayAppointments || 0,
      monthlyRevenue: revenue || 0
    }
  }, 'Dashboard data retrieved successfully');
});

// Get salon profile
export const getProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Get user record to find salon
  const User = (await import('../models/User.js')).default;
  const user = await User.findById(userId);
  if (!user || user.type !== 'salon') {
    return notFoundResponse(res, 'Salon user');
  }

  // Find salon by email
  const salon = await Salon.findOne({ email: user.email })
    .populate('staff', 'name email skills employmentStatus')
    .populate('services', 'name category price isActive');

  if (!salon) {
    return notFoundResponse(res, 'Salon profile');
  }

  return successResponse(res, salon, 'Salon profile retrieved successfully');
});

// Update salon profile
export const updateProfile = asyncHandler(async (req, res) => {
  const salonId = req.user.id;
  const updates = req.body;

  // Remove sensitive fields that shouldn't be updated this way
  delete updates.password;
  delete updates.email;
  delete updates._id;

  const salon = await Salon.findByIdAndUpdate(
    salonId,
    { ...updates },
    { new: true, runValidators: true }
  );

  if (!salon) {
    return notFoundResponse(res, 'Salon');
  }

  return successResponse(res, salon, 'Profile updated successfully');
});

// Get available staff (not assigned to any salon)
export const getAvailableStaff = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {
    isActive: true,
    employmentStatus: 'Available',
    setupCompleted: true
  };

  if (req.query.skills) {
    const skills = req.query.skills.split(',');
    filter.skills = { $in: skills };
  }

  const [staff, totalStaff] = await Promise.all([
    Staff.find(filter)
      .select('name email skills experience contactNumber profilePicture')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Staff.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalStaff / limit);

  return paginatedResponse(res, staff, {
    page,
    limit,
    totalPages,
    totalItems: totalStaff
  });
});

// Hire staff member
export const hireStaff = asyncHandler(async (req, res) => {
  const salonId = req.user.id;
  const { staffId, salary, joiningDate } = req.body;

  const [salon, staff] = await Promise.all([
    Salon.findById(salonId),
    Staff.findById(staffId)
  ]);

  if (!salon) {
    return notFoundResponse(res, 'Salon');
  }

  if (!staff) {
    return notFoundResponse(res, 'Staff member');
  }

  if (staff.employmentStatus !== 'Available') {
    return errorResponse(res, 'Staff member is not available for hire', 400);
  }

  // Update staff employment details
  staff.assignedSalon = salonId;
  staff.employmentStatus = 'Employed';
  staff.salary = salary;
  staff.joiningDate = joiningDate || new Date();

  await staff.save();

  // Add staff to salon's staff array
  await salon.addStaff(staffId);

  return successResponse(res, staff, 'Staff member hired successfully');
});

// Remove staff member
export const removeStaff = asyncHandler(async (req, res) => {
  const salonId = req.user.id;
  const { staffId } = req.params;

  const [salon, staff] = await Promise.all([
    Salon.findById(salonId),
    Staff.findById(staffId)
  ]);

  if (!salon) {
    return notFoundResponse(res, 'Salon');
  }

  if (!staff) {
    return notFoundResponse(res, 'Staff member');
  }

  if (staff.assignedSalon.toString() !== salonId.toString()) {
    return errorResponse(res, 'This staff member is not assigned to your salon', 403);
  }

  // Update staff employment status
  staff.assignedSalon = null;
  staff.employmentStatus = 'Available';
  staff.salary = undefined;

  await staff.save();

  // Remove staff from salon's staff array
  await salon.removeStaff(staffId);

  return successResponse(res, null, 'Staff member removed successfully');
});

// Get salon appointments
export const getAppointments = asyncHandler(async (req, res) => {
  const salonId = req.user.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { salonId };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.date) {
    const date = new Date(req.query.date);
    filter.appointmentDate = {
      $gte: new Date(date.setHours(0, 0, 0, 0)),
      $lt: new Date(date.setHours(23, 59, 59, 999))
    };
  }

  const [appointments, totalAppointments] = await Promise.all([
    Appointment.find(filter)
      .populate('customerId', 'name email contactNumber')
      .populate('staffId', 'name skills')
      .populate('services.serviceId', 'name price duration')
      .skip(skip)
      .limit(limit)
      .sort({ appointmentDate: -1, appointmentTime: -1 }),
    Appointment.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalAppointments / limit);

  return paginatedResponse(res, appointments, {
    page,
    limit,
    totalPages,
    totalItems: totalAppointments
  });
});

// Update appointment status
export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const salonId = req.user.id;
  const { appointmentId } = req.params;
  const { status, salonNotes } = req.body;

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    salonId: salonId
  });

  if (!appointment) {
    return notFoundResponse(res, 'Appointment');
  }

  await appointment.updateStatus(status, 'Salon');

  if (salonNotes) {
    appointment.salonNotes = salonNotes;
    await appointment.save();
  }

  return successResponse(res, appointment, 'Appointment status updated successfully');
});

export default {
  register,
  updateDetails,
  setupSalon,
  getDashboard,
  getDashboardById,
  getProfile,
  updateProfile,
  getAvailableStaff,
  hireStaff,
  removeStaff,
  getAppointments,
  updateAppointmentStatus
};