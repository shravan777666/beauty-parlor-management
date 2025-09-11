import Staff from '../models/Staff.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Salon from '../models/Salon.js';
import jwt from 'jsonwebtoken';
import { 
  successResponse, 
  errorResponse, 
  paginatedResponse,
  notFoundResponse,
  asyncHandler 
} from '../utils/responses.js';

// Helper to sign JWT. Accepts either a user object or an id.
const signToken = (userOrId) => {
  const id = userOrId && userOrId._id ? userOrId._id.toString() : userOrId;
  // Try to include useful public claims so other middleware can read them
  const payload = {
    id,
    type: 'staff',
    setupCompleted: userOrId && userOrId.setupCompleted ? !!userOrId.setupCompleted : false,
  };
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

// Staff registration
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || !email || !password || !confirmPassword) {
    return errorResponse(res, 'Name, email and passwords are required', 400);
  }

  if (password !== confirmPassword) {
    return errorResponse(res, 'Passwords do not match', 400);
  }

  // Check existing auth user
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return errorResponse(res, 'Email already in use', 400);
  }

  // Prevent duplicate staff/profile records
  const existingStaffProfile = await Staff.findOne({ email });
  if (existingStaffProfile) {
    return errorResponse(res, 'A staff profile with this email already exists', 400);
  }

  // Create central User for authentication (this hashes password in User pre-save)
  const user = await User.create({ name, email, password, type: 'staff', setupCompleted: false });

  // Create staff profile linked to user
  const staffProfile = await Staff.create({ name, email, user: user._id });

  // Sign a token using the newly created user (pass the user object so payload has required claims)
  const token = signToken(user);

  const safeUser = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    type: user.type,
    setupCompleted: user.setupCompleted,
  };

  return successResponse(res, { token, user: safeUser }, 'Staff registered successfully', 201);
});

// Update additional staff details
export const updateDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { phone, gender, address, experience } = req.body;

  const staff = await Staff.findById(id);

  if (!staff) {
    return notFoundResponse(res, 'Staff');
  }

  staff.phone = phone;
  staff.gender = gender;
  staff.address = address;
  staff.experience = experience;
  staff.setupCompleted = true;

  await staff.save();

  successResponse(res, staff, 'Details updated successfully');
});

// Complete staff profile setup
export const setupProfile = asyncHandler(async (req, res) => {
  const staffId = req.user.id;
  const {
    contactNumber,
    skills,
    experience,
    availability,
    specialization,
    dateOfBirth,
    gender
  } = req.body;

  const staff = await Staff.findById(staffId);
  if (!staff) {
    return notFoundResponse(res, 'Staff profile');
  }

  // If some fields were sent as JSON strings (FormData), try to parse them
  const parseIfString = (val) => {
    if (!val) return val;
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch (e) {
        return val;
      }
    }
    return val;
  };

  const parsedSkills = parseIfString(skills) || staff.skills;
  const parsedExperience = parseIfString(experience) || staff.experience;
  const parsedAvailability = parseIfString(availability) || staff.availability;

  // Update staff information
  staff.contactNumber = contactNumber || staff.contactNumber;
  staff.skills = Array.isArray(parsedSkills) ? parsedSkills : staff.skills;
  staff.experience = parsedExperience;
  staff.availability = parsedAvailability;
  staff.specialization = specialization || staff.specialization;
  staff.dateOfBirth = dateOfBirth || staff.dateOfBirth;
  staff.gender = gender || staff.gender;
  staff.setupCompleted = true;

  await staff.save();

  return successResponse(res, staff, 'Profile setup completed successfully');
});

// Get staff dashboard
export const getDashboard = asyncHandler(async (req, res) => {
  const staffId = req.user.id;

  const staffInfo = await Staff.findById(staffId);

  const [
    totalAppointments,
    todayAppointments,
    upcomingAppointments,
    completedAppointments,
    assignedSalon
  ] = await Promise.all([
    Appointment.countDocuments({ staffId }),
    Appointment.countDocuments({ 
      staffId, 
      appointmentDate: {
        $gte: new Date(new Date().setHours(0, 0, 0, 0)),
        $lt: new Date(new Date().setHours(23, 59, 59, 999))
      }
    }),
    Appointment.countDocuments({ 
      staffId,
      status: { $in: ['Pending', 'Confirmed'] },
      appointmentDate: { $gte: new Date() }
    }),
    Appointment.countDocuments({ staffId, status: 'Completed' }),
    staffInfo.assignedSalon ? Salon.findById(staffInfo.assignedSalon).select('salonName ownerName') : null
  ]);

  return successResponse(res, {
    staffInfo,
    assignedSalon,
    statistics: {
      totalAppointments,
      todayAppointments,
      upcomingAppointments,
      completedAppointments
    }
  }, 'Dashboard data retrieved successfully');
});

// Get staff profile
export const getProfile = asyncHandler(async (req, res) => {
  const staffId = req.user.id;

  const staff = await Staff.findById(staffId)
    .populate('assignedSalon', 'salonName ownerName contactNumber');

  if (!staff) {
    return notFoundResponse(res, 'Staff profile');
  }

  return successResponse(res, staff, 'Profile retrieved successfully');
});

// Update staff profile
export const updateProfile = asyncHandler(async (req, res) => {
  const staffId = req.user.id;
  const updates = req.body;

  // Remove sensitive fields
  delete updates.password;
  delete updates.email;
  delete updates.assignedSalon;
  delete updates.employmentStatus;

  const staff = await Staff.findByIdAndUpdate(
    staffId,
    { ...updates },
    { new: true, runValidators: true }
  );

  if (!staff) {
    return notFoundResponse(res, 'Staff profile');
  }

  return successResponse(res, staff, 'Profile updated successfully');
});

// Update availability
export const updateAvailability = asyncHandler(async (req, res) => {
  const staffId = req.user.id;
  const { availability } = req.body;

  const staff = await Staff.findById(staffId);
  if (!staff) {
    return notFoundResponse(res, 'Staff profile');
  }

  staff.availability = availability;
  await staff.save();

  return successResponse(res, staff.availability, 'Availability updated successfully');
});

// Get staff appointments
export const getAppointments = asyncHandler(async (req, res) => {
  const staffId = req.user.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { staffId };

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
      .populate('salonId', 'salonName')
      .populate('services.serviceId', 'name price duration')
      .skip(skip)
      .limit(limit)
      .sort({ appointmentDate: 1, appointmentTime: 1 }),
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
  const staffId = req.user.id;
  const { appointmentId } = req.params;
  const { status, staffNotes } = req.body;

  const appointment = await Appointment.findOne({
    _id: appointmentId,
    staffId: staffId
  });

  if (!appointment) {
    return notFoundResponse(res, 'Appointment');
  }

  await appointment.updateStatus(status, 'Staff');

  if (staffNotes) {
    appointment.staffNotes = staffNotes;
    await appointment.save();
  }

  return successResponse(res, appointment, 'Appointment status updated successfully');
});

// Get today's schedule
export const getTodaySchedule = asyncHandler(async (req, res) => {
  const staffId = req.user.id;
  const today = new Date();

  const appointments = await Appointment.find({
    staffId,
    appointmentDate: {
      $gte: new Date(today.setHours(0, 0, 0, 0)),
      $lt: new Date(today.setHours(23, 59, 59, 999))
    },
    status: { $in: ['Confirmed', 'In-Progress', 'Pending'] }
  })
  .populate('customerId', 'name contactNumber')
  .populate('services.serviceId', 'name duration')
  .sort({ appointmentTime: 1 });

  return successResponse(res, appointments, "Today's schedule retrieved successfully");
});

export default {
  register,
  updateDetails,
  setupProfile,
  getDashboard,
  getProfile,
  updateProfile,
  updateAvailability,
  getAppointments,
  updateAppointmentStatus,
  getTodaySchedule
};