import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, FileText, PlusCircle, ShieldAlert, ChevronLeft, ChevronRight, Home } from 'lucide-react';

const Sidebar = ({ collapsed, toggleSidebar }) => {
  const { user } = useAuth();
  
  if (!user) return null;

  const isTeacher = user.role === 'teacher';
  const isAdmin = user.role === 'admin';

  const linkStyle = ({ isActive }) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: collapsed ? 'center' : 'flex-start',
    gap: collapsed ? '0' : '12px',
    padding: collapsed ? '12px' : '12px 16px',
    borderRadius: '8px',
    color: isActive ? 'white' : 'var(--text-secondary)',
    backgroundColor: isActive ? 'var(--primary)' : 'transparent',
    fontWeight: isActive ? '600' : '500',
    transition: 'all 0.2s ease',
    marginBottom: '8px',
    boxShadow: isActive ? '0 4px 10px rgba(79, 70, 229, 0.15)' : 'none'
  });

  return (
    <aside style={{
      width: collapsed ? '72px' : '260px',
      height: 'calc(100vh - 70px)',
      position: 'sticky',
      top: '70px',
      left: 0,
      backgroundColor: 'var(--bg-dark)',
      borderRight: '1px solid var(--border)',
      padding: collapsed ? '24px 8px' : '24px 16px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      zIndex: 30,
      transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1), padding 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
    }}>
      {/* Floating Toggle Collapse Button on Border */}
      <button 
        onClick={toggleSidebar}
        style={{
          position: 'absolute',
          right: '-14px',
          top: '20px',
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          backgroundColor: 'var(--bg-dark)',
          border: '1px solid var(--border)',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          zIndex: 100,
          transition: 'all 0.2s ease',
          outline: 'none',
          padding: 0
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.1)';
          e.currentTarget.style.color = 'var(--primary)';
          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.color = 'var(--text-secondary)';
          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
        }}
        title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      <div>
        <nav style={{ display: 'flex', flexDirection: 'column' }}>
          {isTeacher && (
            <>
              <NavLink to="/teacher" end style={linkStyle} title={collapsed ? "Overview" : undefined}>
                <LayoutDashboard size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>Overview</span>}
              </NavLink>
              <NavLink to="/teacher/reports" style={linkStyle} title={collapsed ? "My Reports" : undefined}>
                <FileText size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>My Reports</span>}
              </NavLink>
              <NavLink to="/teacher/create" style={linkStyle} title={collapsed ? "Create Report" : undefined}>
                <PlusCircle size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>Create Report</span>}
              </NavLink>
            </>
          )}

          {isAdmin && (
            <>
              <NavLink to="/admin" end style={linkStyle} title={collapsed ? "Overview" : undefined}>
                <LayoutDashboard size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>Overview</span>}
              </NavLink>
              <NavLink to="/admin/reports" style={linkStyle} title={collapsed ? "Manage Reports" : undefined}>
                <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                {!collapsed && <span>Manage Reports</span>}
              </NavLink>
            </>
          )}

          {/* Divider */}
          <div style={{
            height: '1px',
            backgroundColor: 'var(--border)',
            margin: '12px 8px 16px 8px'
          }} />

          <NavLink to="/" style={linkStyle} title={collapsed ? "Public Portal" : undefined}>
            <Home size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Public Portal</span>}
          </NavLink>
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
