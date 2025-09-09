import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const StaffSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, default: 'staff' },
    phone: { type: String },
    gender: { type: String, enum: ['Male', 'Female', 'Other'] },
    address: { type: String },
    experience: { type: Number },
    skills: [{ type: String }],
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

// Hash password before saving
StaffSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

export default mongoose.models.Staff || mongoose.model('Staff', StaffSchema);