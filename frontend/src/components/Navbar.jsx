import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, Activity, Globe, Sun, Moon } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [theme, setTheme] = React.useState(() => {
    const stored = localStorage.getItem('theme');
    // Default to 'light' (White Theme UI)
    return stored || 'light';
  });

  React.useEffect(() => {
    if (theme === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isMainPage = pathname === '/';
  const isLoginPage = pathname === '/login';

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 40,
      height: '70px',
      display: 'grid',
      gridTemplateColumns: isMainPage ? '1fr auto 1fr' : 'auto 1fr auto',
      alignItems: 'center',
      padding: '0 24px',
      backgroundColor: 'var(--bg-dark)',
      borderBottom: 'none',
      transition: 'background-color 0.3s ease'
    }}>
      {/* Left Column */}
      <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
        {!isMainPage && !isLoginPage && (
          <Link to="/" style={{ display: 'flex', alignItems: 'center' }}>
            <img 
              src={theme === 'light' ? '/logo-black.svg' : '/logo.svg'} 
              alt="VidyaGyan Logo" 
              style={{ height: '38px', width: 'auto', objectFit: 'contain', display: 'block' }}
            />
          </Link>
        )}
      </div>

      {/* Center Column */}
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        {isMainPage && (
          <Link to="/" style={{ display: 'flex', alignItems: 'center' }}>
            <img 
              src={theme === 'light' ? '/logo-black.svg' : '/logo.svg'} 
              alt="VidyaGyan Logo" 
              style={{ height: '38px', width: 'auto', objectFit: 'contain', display: 'block' }}
            />
          </Link>
        )}
      </div>

      {/* Right Column Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '16px' }}>

        <button 
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '8px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-secondary)',
            transition: 'color 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {user ? (
          <>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '6px 12px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid var(--border)'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: user.role === 'admin' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                border: `1px solid ${user.role === 'admin' ? 'var(--danger)' : 'var(--accent)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: user.role === 'admin' ? 'var(--danger)' : 'var(--accent)',
                fontWeight: 'bold',
                fontSize: '0.9rem'
              }}>
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div style={{ display: 'none', flexDirection: 'column', textAlign: 'left' }} className="md-flex-desktop">
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{user.fullName}</span>
                <span className={`badge ${user.role === 'admin' ? 'badge-draft' : 'badge-submitted'}`} style={{ fontSize: '0.65rem', padding: '1px 6px', marginTop: '2px', width: 'fit-content' }}>
                  {user.role}
                </span>
              </div>
            </div>
            <button 
              onClick={handleLogout} 
              className="btn btn-secondary" 
              style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
            >
              <LogOut size={15} /> Logout
            </button>
          </>
        ) : (
          <Link to="/login" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
            Sign In
          </Link>
        )}
      </div>

      <style>{`
        @media (min-width: 768px) {
          .md-flex-desktop {
            display: flex !important;
          }
        }
      `}</style>
    </nav>
  );
};

export default Navbar;
