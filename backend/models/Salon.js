import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const SalonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, default: 'salon' },
    phone: { type: String },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },
    address: { type: String },
    experience: { type: Number },
    salonName: { type: String },
    salonAddress: { 
      type: mongoose.Schema.Types.Mixed // Can be string or object
    },
    contactNumber: { type: String },
    businessHours: {
      openTime: { type: String },
      closeTime: { type: String },
      workingDays: [{ type: String }]
    },
    description: { type: String },
    salonImage: { type: String },
    licenseNumber: { type: String },
    isActive: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    setupCompleted: { type: Boolean, default: false },
    staff: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Staff' }],
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
  },
  { timestamps: true }
);

// Hash password before saving
SalonSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

SalonSchema.methods.addStaff = function (staffId) {
  if (!this.staff.includes(staffId)) this.staff.push(staffId);
  return this.save();
};

SalonSchema.methods.removeStaff = function (staffId) {
  this.staff = this.staff.filter((s) => s.toString() !== staffId.toString());
  return this.save();
};

export default mongoose.models.Salon || mongoose.model('Salon', SalonSchema);