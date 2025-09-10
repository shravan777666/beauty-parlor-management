import mongoose from 'mongoose';

const StaffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Reference to central User document (auth source) - authentication is handled by the User model
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, default: 'staff' },
    contactNumber: { type: String },
    phone: { type: String },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },
    // Structured address captured during setup
    address: {
      street: { type: String },
      city: { type: String },
      state: { type: String },
      postalCode: { type: String },
      country: { type: String }
    },
    // Structured experience object
    experience: {
      years: { type: Number, default: 0 },
      description: { type: String, default: '' }
    },
    skills: [{ type: String }],
    specialization: { type: String },
    dateOfBirth: { type: Date },
    // Availability structure used by UI
    availability: {
      workingDays: [{ type: String }],
      workingHours: {
        startTime: { type: String },
        endTime: { type: String }
      },
      breakTime: {
        startTime: { type: String },
        endTime: { type: String }
      }
    },
    profilePicture: { type: String },
    isActive: { type: Boolean, default: true },
    setupCompleted: { type: Boolean, default: false },
    employmentStatus: { type: String, default: 'Available' },
    assignedSalon: { type: mongoose.Schema.Types.ObjectId, ref: 'Salon', default: null },
    salary: { type: Number },
    joiningDate: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.models.Staff || mongoose.model('Staff', StaffSchema);
