import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { 
  Users, 
  Store, 
  Calendar, 
  DollarSign,
  User,
  LogOut,
  Home,
  ChevronRight
} from 'lucide-react';
import { adminService } from '../../services/admin';

// Stat Card Component
const StatCard = ({ title, value, icon, color, unit = '' }) => {
  const Icon = icon;
  return (
    <div className={`bg-white p-6 rounded-2xl shadow-lg hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 border-l-4 ${color}`}>
      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <p className="text-sm text-gray-500 font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-800">{unit}{value.toLocaleString()}</p>
        </div>
        <div className="p-3 bg-gray-100 rounded-xl">
          <Icon className="h-6 w-6 text-gray-600" />
        </div>
      </div>
    </div>
  );
};

// Quick Action Button Component
const ActionButton = ({ title, icon, onClick }) => {
  const Icon = icon;
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center justify-between p-4 bg-white rounded-xl shadow-md hover:bg-gray-50 transform hover:scale-105 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
    >
      <div className="flex items-center">
        <Icon className="h-6 w-6 text-primary-600 mr-4" />
        <span className="text-lg font-semibold text-gray-700">{title}</span>
      </div>
      <ChevronRight className="h-5 w-5 text-gray-400" />
    </button>
  );
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSalons: 0,
    totalStaff: 0,
    totalCustomers: 0,
    totalAppointments: 0,
    activeAppointments: 0,
    completedAppointments: 0,
    totalRevenue: 0
  });

  useEffect(() => {
    fetchDashboardStats();

    // Listen for salon approval events to refresh stats in real-time
    const handleSalonApproved = () => {
      console.log('Salon approved event received, refreshing dashboard stats...');
      fetchDashboardStats();
    };

    window.addEventListener('salonApproved', handleSalonApproved);

    // Cleanup event listener on component unmount
    return () => {
      window.removeEventListener('salonApproved', handleSalonApproved);
    };
  }, []);
  
  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      const data = await adminService.getDashboardStats();
      setStats({
        totalSalons: data.totalSalons || 0,
        totalStaff: data.totalStaff || 0,
        totalCustomers: data.totalCustomers || 0,
        totalAppointments: data.totalAppointments || 0,
        activeAppointments: data.activeAppointments || 0,
        completedAppointments: data.completedAppointments || 0,
        totalRevenue: data.totalRevenue || 0
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading admin dashboard..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <h1 className="text-xl font-bold text-gray-800">Admin Dashboard</h1>
            <div className="flex items-center space-x-2">
              <Link to="/" className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                <Home className="h-5 w-5 text-gray-600" />
              </Link>
              <button onClick={logout} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                <LogOut className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">Welcome, {user?.name || 'Admin'}!</h2>
            <p className="mt-1 text-md text-gray-500">Here's a summary of your application's activity.</p>
          </div>
          <button 
            onClick={() => navigate('/admin/salons')}
            className="mt-4 md:mt-0 flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg shadow-md hover:bg-primary-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            <Store className="h-5 w-5 mr-2" />
            Manage Salons
          </button>
        </div>

        {/* Main Statistics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <StatCard title="Total Salons" value={stats.totalSalons} icon={Store} color="border-primary-500" />
          <StatCard title="Total Staff" value={stats.totalStaff} icon={Users} color="border-secondary-500" />
          <StatCard title="Total Customers" value={stats.totalCustomers} icon={User} color="border-success-500" />
          <StatCard title="Total Revenue" value={stats.totalRevenue} icon={DollarSign} color="border-warning-500" unit="₹" />
        </div>

        {/* Appointment Statistics */}
        <div className="mb-12">
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Appointment Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Appointments" value={stats.totalAppointments} icon={Calendar} color="border-gray-400" />
                <StatCard title="Active Appointments" value={stats.activeAppointments} icon={Calendar} color="border-gray-400" />
                <StatCard title="Completed Appointments" value={stats.completedAppointments} icon={Calendar} color="border-gray-400" />
            </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h3 className="text-2xl font-bold text-gray-800 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ActionButton 
              title="Pending Approvals" 
              icon={Store} 
              onClick={() => navigate('/admin/pending-approvals')} 
            />
            <ActionButton title="Manage Salons" icon={Store} onClick={() => navigate('/admin/salons')} />
            <ActionButton title="Manage Staff" icon={Users} onClick={() => navigate('/admin/staff')} />
            <ActionButton title="Manage Customers" icon={User} onClick={() => navigate('/admin/customers')} />
            <ActionButton title="View Appointments" icon={Calendar} onClick={() => navigate('/admin/appointments')} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
