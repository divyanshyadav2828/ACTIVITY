import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Pages
import LoginPage from './pages/LoginPage';
import PublicPortal from './pages/PublicPortal';
import PublicReportDetail from './pages/PublicReportDetail';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import MyReports from './pages/teacher/MyReports';
import CreateReport from './pages/teacher/CreateReport';
import EditReport from './pages/teacher/EditReport';
import ViewReportTeacher from './pages/teacher/ViewReport';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AllReports from './pages/admin/AllReports';
import EditReportAdmin from './pages/admin/EditReport';
import ViewReportAdmin from './pages/admin/ViewReport';

// Shared Layout Wrapper for Dashboards
const DashboardLayout = ({ allowedRoles }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  const toggleSidebar = () => {
    setSidebarCollapsed(prev => {
      const val = !prev;
      localStorage.setItem('sidebar_collapsed', String(val));
      return val;
    });
  };

  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
        <Navbar />
        <div style={{ display: 'flex', flex: 1 }}>
          <Sidebar collapsed={sidebarCollapsed} toggleSidebar={toggleSidebar} />
          <main style={{ 
            flex: 1, 
            backgroundColor: 'var(--bg-dark)', 
            minHeight: 'calc(100vh - 70px)', 
            overflowY: 'auto',
            transition: 'padding-left 0.3s ease'
          }}>
            <Routes>
              {/* Teacher Routes */}
              {allowedRoles.includes('teacher') && (
                <>
                  <Route path="/" element={<TeacherDashboard />} />
                  <Route path="/reports" element={<MyReports />} />
                  <Route path="/create" element={<CreateReport />} />
                  <Route path="/reports/:id" element={<ViewReportTeacher />} />
                  <Route path="/reports/:id/edit" element={<EditReport />} />
                </>
              )}
              {/* Admin Routes */}
              {allowedRoles.includes('admin') && (
                <>
                  <Route path="/" element={<AdminDashboard />} />
                  <Route path="/reports" element={<AllReports />} />
                  <Route path="/reports/:id" element={<ViewReportAdmin />} />
                  <Route path="/reports/:id/edit" element={<EditReportAdmin />} />
                </>
              )}
            </Routes>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
};

// General Public Layout
const PublicLayout = ({ children }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <div style={{ flex: 1, backgroundColor: 'var(--bg-dark)' }}>
        {children}
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Toaster 
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            fontSize: '0.9rem',
            borderRadius: '8px'
          }
        }}
      />
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<PublicLayout><PublicPortal /></PublicLayout>} />
        <Route path="/report/:id" element={<PublicLayout><PublicReportDetail /></PublicLayout>} />
        <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />

        {/* Dashboard Routes */}
        <Route path="/teacher/*" element={<DashboardLayout allowedRoles={['teacher']} />} />
        <Route path="/admin/*" element={<DashboardLayout allowedRoles={['admin']} />} />

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
