import Admin from '../models/Admin.js';
import Salon from '../models/Salon.js';
import Staff from '../models/Staff.js';
import Customer from '../models/Customer.js';
import Appointment from '../models/Appointment.js';
import Service from '../models/Service.js';
import { 
  successResponse, 
  errorResponse, 
  paginatedResponse,
  asyncHandler 
} from '../utils/responses.js';

// Get admin dashboard statistics
export const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalSalons,
    totalStaff,
    totalCustomers,
    totalAppointments,
    activeAppointments,
    completedAppointments,
    totalRevenue
  ] = await Promise.all([
    Salon.countDocuments({ isActive: true }),
    Staff.countDocuments({ isActive: true }),
    Customer.countDocuments({ isActive: true }),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: { $in: ['Pending', 'Confirmed', 'In-Progress'] } }),
    Appointment.countDocuments({ status: 'Completed' }),
    Appointment.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: null, total: { $sum: '$finalAmount' } } }
    ])
  ]);

  const revenue = totalRevenue.length > 0 ? totalRevenue[0].total : 0;

  return successResponse(res, {
    overview: {
      totalSalons,
      totalStaff,
      totalCustomers,
      totalAppointments,
      activeAppointments,
      completedAppointments,
      totalRevenue: revenue
    }
  }, 'Dashboard statistics retrieved successfully');
});

// Get all salons with pagination
export const getAllSalons = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { isActive: true };
  if (req.query.search) {
    filter.$or = [
      { salonName: { $regex: req.query.search, $options: 'i' } },
      { ownerName: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const [salons, totalSalons] = await Promise.all([
    Salon.find(filter)
      .populate('staff', 'name email skills')
      .populate('services', 'name category price')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Salon.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalSalons / limit);

  return paginatedResponse(res, salons, {
    page,
    limit,
    totalPages,
    totalItems: totalSalons
  });
});

// Update salon status
export const updateSalonStatus = asyncHandler(async (req, res) => {
  const { salonId } = req.params;
  const { isActive, isVerified } = req.body;

  const salon = await Salon.findById(salonId);
  if (!salon) {
    return errorResponse(res, 'Salon not found', 404);
  }

  if (isActive !== undefined) salon.isActive = isActive;
  if (isVerified !== undefined) salon.isVerified = isVerified;

  await salon.save();

  return successResponse(res, salon, 'Salon status updated successfully');
});

// Delete salon
export const deleteSalon = asyncHandler(async (req, res) => {
  const { salonId } = req.params;

  const salon = await Salon.findById(salonId);
  if (!salon) {
    return errorResponse(res, 'Salon not found', 404);
  }

  // Soft delete by setting isActive to false
  salon.isActive = false;
  await salon.save();

  // Also deactivate associated staff
  await Staff.updateMany(
    { assignedSalon: salonId },
    { isActive: false, employmentStatus: 'Inactive' }
  );

  return successResponse(res, null, 'Salon deleted successfully');
});

// Get all staff with pagination
export const getAllStaff = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { isActive: true };
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { skills: { $in: [new RegExp(req.query.search, 'i')] } }
    ];
  }

  const [staff, totalStaff] = await Promise.all([
    Staff.find(filter)
      .populate('assignedSalon', 'salonName ownerName')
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

// Get all customers with pagination
export const getAllCustomers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { isActive: true };
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { contactNumber: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const [customers, totalCustomers] = await Promise.all([
    Customer.find(filter)
      .select('-password')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Customer.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalCustomers / limit);

  return paginatedResponse(res, customers, {
    page,
    limit,
    totalPages,
    totalItems: totalCustomers
  });
});

// Get all appointments with pagination
export const getAllAppointments = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = {};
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
      .populate('salonId', 'salonName ownerName')
      .populate('staffId', 'name skills')
      .populate('services.serviceId', 'name category')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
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

// Get pending salon approvals
export const getPendingSalons = asyncHandler(async (req, res) => {
  const pendingSalons = await Salon.find({
    setupCompleted: true,
    approvalStatus: 'pending'
  }).select('-password');

  return successResponse(res, { salons: pendingSalons }, 'Pending salons retrieved successfully');
});

// Approve salon
export const approveSalon = asyncHandler(async (req, res) => {
  const { salonId } = req.params;

  const salon = await Salon.findById(salonId);
  if (!salon) {
    return errorResponse(res, 'Salon not found', 404);
  }

  salon.approvalStatus = 'approved';
  salon.isVerified = true;
  await salon.save();

  // You might want to send an email notification here
  // await sendApprovalEmail(salon.email);

  return successResponse(res, salon, 'Salon approved successfully');
});

// Reject salon
export const rejectSalon = asyncHandler(async (req, res) => {
  const { salonId } = req.params;
  const { reason } = req.body;

  if (!reason) {
    return errorResponse(res, 'Rejection reason is required', 400);
  }

  const salon = await Salon.findById(salonId);
  if (!salon) {
    return errorResponse(res, 'Salon not found', 404);
  }

  salon.approvalStatus = 'rejected';
  salon.rejectionReason = reason;
  await salon.save();

  // You might want to send an email notification here
  // await sendRejectionEmail(salon.email, reason);

  return successResponse(res, salon, 'Salon rejected successfully');
});

export default {
  getDashboardStats,
  getAllSalons,
  updateSalonStatus,
  deleteSalon,
  getAllStaff,
  getAllCustomers,
  getAllAppointments,
  getPendingSalons,
  approveSalon,
  rejectSalon
};