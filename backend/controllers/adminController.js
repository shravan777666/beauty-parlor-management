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
    Salon.countDocuments({ isActive: true, approvalStatus: 'approved' }), // Only count approved salons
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
    totalSalons,
    totalStaff,
    totalCustomers,
    totalAppointments,
    activeAppointments,
    completedAppointments,
    totalRevenue: revenue
  }, 'Dashboard statistics retrieved successfully');
});

// Get total approved salons count (separate endpoint for real-time updates)
export const getApprovedSalonsCount = asyncHandler(async (req, res) => {
  const count = await Salon.countDocuments({ 
    isActive: true, 
    approvalStatus: 'approved' 
  });

  return successResponse(res, { count }, 'Approved salons count retrieved successfully');
});

// Get all salons with pagination
export const getAllSalons = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { 
    isActive: true,
    approvalStatus: 'approved' // Only show approved salons in manage salons
  };
  if (req.query.search) {
    filter.$or = [
      { salonName: { $regex: req.query.search, $options: 'i' } },
      { ownerName: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  try {
    console.log('=== GET ALL SALONS DEBUG ===');
    console.log('Filter being used:', filter);
    
    // First, let's see all salons regardless of approval status for debugging
    const allSalons = await Salon.find({ isActive: true }).select('salonName email approvalStatus').lean();
    console.log('All active salons:', allSalons.map(s => ({
      salonName: s.salonName,
      email: s.email,
      approvalStatus: s.approvalStatus
    })));
    
    const [salons, totalSalons] = await Promise.all([
      Salon.find(filter)
        .populate('staff', 'name email skills employmentStatus')
        .populate('services', 'name category price duration isActive')
        .select('salonName ownerName email contactNumber address salonAddress businessHours description documents approvalStatus isVerified createdAt staff services')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean(), // Use lean() for better performance and to avoid issues
      Salon.countDocuments(filter)
    ]);
    
    console.log('Approved salons found:', salons.length);

    // Ensure ownerName exists for older records
    const salonsWithOwnerName = salons.map(salon => ({
      ...salon,
      ownerName: salon.ownerName || salon.salonName || 'Unknown Owner'
    }));

    const totalPages = Math.ceil(totalSalons / limit);

    return paginatedResponse(res, salonsWithOwnerName, {
      page,
      limit,
      totalPages,
      totalItems: totalSalons
    });
  } catch (error) {
    console.error('Error in getAllSalons:', error);
    return errorResponse(res, `Failed to fetch salons: ${error.message}`, 500);
  }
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
  console.log('=== GETTING PENDING SALONS ===');
  
  try {
    // First, let's check all salons to debug the issue
    const allSalons = await Salon.find({}).select('salonName email approvalStatus setupCompleted').lean();
    console.log('All salons in database:', allSalons.map(s => ({
      id: s._id,
      salonName: s.salonName,
      email: s.email,
      approvalStatus: s.approvalStatus,
      setupCompleted: s.setupCompleted
    })));
    
    // Find all salons with pending status (case insensitive and handle null/undefined)
    const pendingSalons = await Salon.find({
      $or: [
        { approvalStatus: 'pending' },
        { approvalStatus: 'Pending' },
        { approvalStatus: { $exists: false } },
        { approvalStatus: null }
      ]
    }).select('-password').lean();
    
    console.log('Found pending salons:', pendingSalons.length);
    
    // Ensure ownerName exists for all records and set default approval status
    const salonsWithOwnerName = pendingSalons.map(salon => ({
      ...salon,
      ownerName: salon.ownerName || salon.salonName || 'Unknown Owner',
      approvalStatus: salon.approvalStatus || 'pending'
    }));
    
    console.log('Salon details:', salonsWithOwnerName.map(s => ({
      id: s._id,
      salonName: s.salonName,
      ownerName: s.ownerName,
      email: s.email,
      setupCompleted: s.setupCompleted,
      approvalStatus: s.approvalStatus
    })));

    return successResponse(res, { salons: salonsWithOwnerName }, 'Pending salons retrieved successfully');
  } catch (error) {
    console.error('Error in getPendingSalons:', error);
    return errorResponse(res, `Failed to fetch pending salons: ${error.message}`, 500);
  }
});

// Approve salon
export const approveSalon = asyncHandler(async (req, res) => {
  const { salonId } = req.params;

  console.log('=== APPROVING SALON ===');
  console.log('Salon ID:', salonId);

  const salon = await Salon.findById(salonId);
  if (!salon) {
    console.log('Salon not found with ID:', salonId);
    return errorResponse(res, 'Salon not found', 404);
  }

  console.log('Salon before approval:', {
    id: salon._id,
    salonName: salon.salonName,
    email: salon.email,
    approvalStatus: salon.approvalStatus,
    isVerified: salon.isVerified
  });

  salon.approvalStatus = 'approved';
  salon.isVerified = true;
  await salon.save();

  console.log('Salon after approval:', {
    id: salon._id,
    salonName: salon.salonName,
    email: salon.email,
    approvalStatus: salon.approvalStatus,
    isVerified: salon.isVerified
  });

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
  getApprovedSalonsCount,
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