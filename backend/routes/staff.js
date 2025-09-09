import express from 'express';
import {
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
} from '../controllers/staffController.js';
import { requireStaff, requireStaffSetup } from '../middleware/roleAuth.js';
import { validateStaffSetup, validatePagination, validateObjectId } from '../middleware/validation.js';

const router = express.Router();

// Public routes
router.post('/register', register);

// All routes below require staff authentication
router.use(requireStaff);

// Details update route
router.put('/details/:id', updateDetails);

// Setup (no setup completion required)
router.post('/setup', validateStaffSetup, setupProfile);

// Routes that require completed setup
router.get('/dashboard', requireStaffSetup, getDashboard);
router.get('/profile', getProfile);
router.patch('/profile', updateProfile);
router.patch('/availability', requireStaffSetup, updateAvailability);

// Appointment Management
router.get('/appointments', requireStaffSetup, validatePagination, getAppointments);
router.get('/schedule/today', requireStaffSetup, getTodaySchedule);
router.patch('/appointments/:appointmentId/status', 
  requireStaffSetup, 
  validateObjectId('appointmentId'), 
  updateAppointmentStatus
);

export default router;