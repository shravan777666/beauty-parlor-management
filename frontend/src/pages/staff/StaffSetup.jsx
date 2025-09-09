import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { staffService } from '../../services/staff';
import { toast } from 'react-hot-toast';
import { Eye, EyeOff, Mail, Lock, User, Phone, Home, Briefcase } from 'lucide-react';

const StaffSetup = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    gender: 'Male',
    address: '',
    experience: '',
  });
  const [staffId, setStaffId] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleRegistration = async (e) => {
    e.preventDefault();
    setLoading(true);

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const response = await staffService.register(formData);
      if (response.success) {
        toast.success('Registration successful! Please complete your profile.');
        setStaffId(response.staff.id);
        login(response); // Log the user in
        setStep(2);
      } else {
        toast.error(response.message || 'Registration failed');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await staffService.updateDetails(staffId, formData);
      if (response.success) {
        toast.success('Profile setup complete!');
        navigate('/staff/dashboard');
      } else {
        toast.error(response.message || 'Failed to update details.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md">
        {step === 1 ? (
          <RegistrationStep 
            formData={formData} 
            handleChange={handleChange} 
            handleSubmit={handleRegistration} 
            loading={loading} 
          />
        ) : (
          <DetailsStep 
            formData={formData} 
            handleChange={handleChange} 
            handleSubmit={handleDetailsSubmit} 
            loading={loading} 
          />
        )}
      </div>
    </div>
  );
};

const RegistrationStep = ({ formData, handleChange, handleSubmit, loading }) => (
  <form onSubmit={handleSubmit} className="space-y-6">
    <h2 className="text-2xl font-bold text-center">Staff Registration</h2>
    {/* Form fields for registration */}
    <InputField icon={<User />} name="name" placeholder="Name" value={formData.name} onChange={handleChange} required />
    <InputField icon={<Mail />} name="email" type="email" placeholder="Email" value={formData.email} onChange={handleChange} required />
    <InputField icon={<Lock />} name="password" type="password" placeholder="Password" value={formData.password} onChange={handleChange} required />
    <InputField icon={<Lock />} name="confirmPassword" type="password" placeholder="Confirm Password" value={formData.confirmPassword} onChange={handleChange} required />
    <button type="submit" disabled={loading} className="w-full btn btn-primary">
      {loading ? 'Registering...' : 'Register'}
    </button>
  </form>
);

const DetailsStep = ({ formData, handleChange, handleSubmit, loading }) => (
  <form onSubmit={handleSubmit} className="space-y-6">
    <h2 className="text-2xl font-bold text-center">Complete Your Profile</h2>
    {/* Form fields for additional details */}
    <InputField icon={<Phone />} name="phone" placeholder="Phone Number" value={formData.phone} onChange={handleChange} required />
    <SelectField name="gender" value={formData.gender} onChange={handleChange} options={['Male', 'Female', 'Other']} />
    <InputField icon={<Home />} name="address" placeholder="Address" value={formData.address} onChange={handleChange} required />
    <InputField icon={<Briefcase />} name="experience" type="number" placeholder="Years of Experience" value={formData.experience} onChange={handleChange} required />
    <button type="submit" disabled={loading} className="w-full btn btn-primary">
      {loading ? 'Saving...' : 'Save Details'}
    </button>
  </form>
);

const InputField = ({ icon, ...props }) => (
  <div className="relative">
    <span className="absolute inset-y-0 left-0 flex items-center pl-3">{icon}</span>
    <input {...props} className="form-input pl-10 w-full" />
  </div>
);

const SelectField = ({ name, value, onChange, options }) => (
  <select name={name} value={value} onChange={onChange} className="form-input w-full">
    {options.map(option => <option key={option} value={option}>{option}</option>)}
  </select>
);

export default StaffSetup;
