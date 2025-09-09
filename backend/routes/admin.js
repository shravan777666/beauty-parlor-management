import express from 'express';
import {
  getDashboardStats,
  getAllSalons,
  updateSalonStatus,
  deleteSalon,
  getAllStaff,
  getAllCustomers,
  getAllAppointments
} from '../controllers/adminController.js';
import { authenticateToken } from '../middleware/auth.js';
import { verifyRoles } from '../middleware/roleAuth.js';
import { validatePagination, validateObjectId } from '../middleware/validation.js';

const router = express.Router();

// All routes require admin authentication
router.use(authenticateToken);
router.use(verifyRoles(['admin']));

// Dashboard
router.get('/dashboard/stats', getDashboardStats);

// Salon Management
router.get('/salons', validatePagination, getAllSalons);
router.patch('/salons/:salonId/status', validateObjectId('salonId'), updateSalonStatus);
router.delete('/salons/:salonId', validateObjectId('salonId'), deleteSalon);

// Staff Management
router.get('/staff', validatePagination, getAllStaff);

// Customer Management
router.get('/customers', validatePagination, getAllCustomers);

// Appointment Management
router.get('/appointments', validatePagination, getAllAppointments);

export default router;