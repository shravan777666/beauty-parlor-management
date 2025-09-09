import { param, query, body, validationResult, header } from 'express-validator';

// Common result handler
const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Validation error', errors: errors.array() });
  }
  next();
};

export const validatePagination = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  handleValidation
];

export const validateObjectId = (name) => [
  param(name).isString().isLength({ min: 8 }), // placeholder validation
  handleValidation
];


// Salon
export const validateSalonSetup = [
  body('salonName').isString().notEmpty(),
  body('salonAddress').isString().notEmpty(),
  handleValidation
];

// Staff
export const validateStaffSetup = [
  body('contactNumber').isString().notEmpty(),
  body('skills').isArray(),
  handleValidation
];

// Service
export const validateService = [
  body('name').isString().notEmpty(),
  body('category').isString().notEmpty(),
  body('price').isNumeric(),
  body('duration').isNumeric(),
  handleValidation
];

// Appointment
export const validateAppointment = [
  body('salonId').isString().notEmpty(),
  body('services').isArray({ min: 1 }),
  body('appointmentDate').isString().notEmpty(),
  body('appointmentTime').isString().notEmpty(),
  handleValidation
];

// Auth
export const validateUserRegistration = [
  body('name').isString().notEmpty(),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('userType').isIn(['admin', 'salon', 'staff', 'customer']).withMessage('Invalid userType'),
  handleValidation
];

export const validateUserLogin = [
  body('email').isEmail(),
  body('password').isString(),
  handleValidation
];

export const validatePasswordReset = [
  body('email').isEmail(),
  handleValidation
];

export const validateOTP = [
  body('email').isEmail(),
  body('otp').isString().isLength({ min: 4, max: 8 }),
  handleValidation
];

export const validateNewPassword = [
  body('email').isEmail(),
  body('newPassword').isLength({ min: 6 }),
  handleValidation
];