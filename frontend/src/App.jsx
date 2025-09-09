import React, { Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import LoadingSpinner from './components/common/LoadingSpinner'

// Lazy load components for better performance
const Home = React.lazy(() => import('./pages/common/Home'))
const Login = React.lazy(() => import('./pages/auth/Login'))
const Register = React.lazy(() => import('./pages/auth/Register'))
const ForgotPassword = React.lazy(() => import('./pages/auth/ForgotPassword'))

// Admin Pages
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard'))

// Salon Pages
const SalonDashboard = React.lazy(() => import('./pages/salon/SalonDashboard'))
const SalonSetup = React.lazy(() => import('./pages/salon/SalonSetup'))

// Staff Pages
const StaffDashboard = React.lazy(() => import('./pages/staff/StaffDashboard'))
const StaffSetup = React.lazy(() => import('./pages/staff/StaffSetup'))

// Customer Pages
const CustomerDashboard = React.lazy(() => import('./pages/customer/CustomerDashboard'))
const BookAppointment = React.lazy(() => import('./pages/customer/BookAppointment'))
const SalonDetails = React.lazy(() => import('./pages/customer/SalonDetails'))

// Common Pages
const About = React.lazy(() => import('./pages/common/About'))
const Contact = React.lazy(() => import('./pages/common/Contact'))
const NotFound = React.lazy(() => import('./pages/common/NotFound'))

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <LoadingSpinner />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.type)) {
    return <Navigate to="/unauthorized" replace />
  }

  return children
}

const Root = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return <LoadingSpinner />
  }

  if (user) {
    return <DashboardRedirect />
  }

  return <Home />
}

// Redirect based on user type and setup status
const DashboardRedirect = () => {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Redirect based on user type and setup completion
  switch (user.type) {
    case 'admin':
      return <Navigate to="/admin/dashboard" replace />
    case 'salon':
      return <Navigate to={user.setupCompleted ? "/salon/dashboard" : "/salon/setup"} replace />
    case 'staff':
      return <Navigate to={user.setupCompleted ? "/staff/dashboard" : "/staff/setup"} replace />
    case 'customer':
      return <Navigate to="/customer/dashboard" replace />
    default:
      return <Navigate to="/login" replace />
  }
}

// Setup Required Route - redirects to setup if not completed
const SetupRequiredRoute = ({ children, setupPath }) => {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!user.setupCompleted) {
    return <Navigate to={setupPath} replace />
  }

  return children
}

function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Root />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />

          {/* Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Dashboard Redirect */}
          <Route path="/dashboard" element={<DashboardRedirect />} />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Salon Routes */}
          <Route
            path="/salon/setup"
            element={
              <ProtectedRoute allowedRoles={['salon']}>
                <SalonSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/salon/dashboard"
            element={
              <ProtectedRoute allowedRoles={['salon']}>
                <SetupRequiredRoute setupPath="/salon/setup">
                  <SalonDashboard />
                </SetupRequiredRoute>
              </ProtectedRoute>
            }
          />

          {/* Staff Routes */}
          <Route
            path="/staff/setup"
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <StaffSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['staff']}>
                <SetupRequiredRoute setupPath="/staff/setup">
                  <StaffDashboard />
                </SetupRequiredRoute>
              </ProtectedRoute>
            }
          />

          {/* Customer Routes */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/book-appointment"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <BookAppointment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/salon/:salonId"
            element={
              <ProtectedRoute allowedRoles={['customer']}>
                <SalonDetails />
              </ProtectedRoute>
            }
          />

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  )
}

export default App