import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(() => document.body.classList.contains('dark'));
  const canvasRef = useRef(null);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.body.classList.contains('dark'));
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initNodes();
    };

    let nodesArray = [];
    
    // Mouse Object
    const mouse = {
      x: null,
      y: null,
      radius: 180 // Interaction radius
    };

    const handleMouseMove = (event) => {
      mouse.x = event.clientX;
      mouse.y = event.clientY;
    };

    const handleMouseLeave = () => {
      mouse.x = null;
      mouse.y = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseout', handleMouseLeave);
    window.addEventListener('resize', handleResize);

    // The Security Node Class
    class SecurityNode {
      constructor(x, y, dx, dy, size, type) {
        this.x = x;
        this.y = y;
        this.dx = dx;
        this.dy = dy;
        this.size = size;
        this.baseSize = size;
        this.type = type; // 0 = Dot, 1 = Padlock, 2 = Binary Text
        this.binaryChar = Math.random() > 0.5 ? '0' : '1';
        this.binaryTimer = 0;
      }

      draw() {
        ctx.beginPath();
        let opacity = 0.3; // Default subtle opacity

        // Check distance to mouse to increase visibility (Encryption reveal effect)
        if (mouse.x !== null && mouse.y !== null) {
          let dist = Math.sqrt(Math.pow(mouse.x - this.x, 2) + Math.pow(mouse.y - this.y, 2));
          if (dist < mouse.radius) {
            opacity = 0.3 + (1 - dist / mouse.radius) * 0.5;
          }
        }

        const isDarkTheme = document.body.classList.contains('dark');
        const colorBase = isDarkTheme ? '200, 200, 200' : '100, 100, 100';

        ctx.fillStyle = `rgba(${colorBase}, ${opacity})`;
        ctx.strokeStyle = `rgba(${colorBase}, ${opacity})`;

        if (this.type === 0) {
          // Draw Data Dot
          ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (this.type === 1) {
          // Draw Mini Padlock
          let w = this.size * 2.5;
          let h = this.size * 2;
          // Body
          ctx.fillRect(this.x - w/2, this.y, w, h);
          // Shackle
          ctx.beginPath();
          ctx.arc(this.x, this.y, w/2.5, Math.PI, 0, false);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          // Draw Binary Data
          ctx.font = `${this.size * 3}px 'Plus Jakarta Sans', sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(this.binaryChar, this.x, this.y);
        }
      }

      update() {
        // Bounce off walls
        if (this.x > canvas.width || this.x < 0) this.dx = -this.dx;
        if (this.y > canvas.height || this.y < 0) this.dy = -this.dy;

        // Move node
        this.x += this.dx;
        this.y += this.dy;

        // Occasionally flip binary char for tech feel
        if (this.type === 2) {
          this.binaryTimer++;
          if (this.binaryTimer > 100) {
            this.binaryChar = Math.random() > 0.5 ? '0' : '1';
            this.binaryTimer = 0;
          }
        }

        this.draw();
      }
    }

    // Initialize Nodes
    const initNodes = () => {
      nodesArray = [];
      let numberOfNodes = (canvas.width * canvas.height) / 12000;
      
      for (let i = 0; i < numberOfNodes; i++) {
        let size = Math.random() * 2 + 1;
        let x = Math.random() * (canvas.width - size * 2) + size;
        let y = Math.random() * (canvas.height - size * 2) + size;
        let dx = (Math.random() - 0.5) * 0.8;
        let dy = (Math.random() - 0.5) * 0.8;
        
        // Assign type: 60% dots, 15% locks, 25% binary
        let rand = Math.random();
        let type = rand < 0.6 ? 0 : (rand < 0.75 ? 1 : 2);

        nodesArray.push(new SecurityNode(x, y, dx, dy, size, type));
      }
    };

    // Draw encryption connections
    const connectNodes = () => {
      for (let a = 0; a < nodesArray.length; a++) {
        for (let b = a; b < nodesArray.length; b++) {
          let distance = Math.sqrt(
            Math.pow(nodesArray[a].x - nodesArray[b].x, 2) + 
            Math.pow(nodesArray[a].y - nodesArray[b].y, 2)
          );
          
          if (distance < 100) {
            let mouseDistA = mouse.x !== null ? Math.sqrt(Math.pow(mouse.x - nodesArray[a].x, 2) + Math.pow(mouse.y - nodesArray[a].y, 2)) : 9999;
            
            let opacity = 0;
            if (mouseDistA < mouse.radius) {
              opacity = 0.8 * (1 - mouseDistA / mouse.radius);
            } else {
              opacity = 0.05;
            }

            if (opacity > 0) {
              const isDarkTheme = document.body.classList.contains('dark');
              const colorBase = isDarkTheme ? '200, 200, 200' : '100, 100, 100';
              ctx.strokeStyle = `rgba(${colorBase}, ${opacity})`;
              ctx.lineWidth = 0.5;
              ctx.beginPath();
              ctx.moveTo(nodesArray[a].x, nodesArray[a].y);
              ctx.lineTo(nodesArray[b].x, nodesArray[b].y);
              ctx.stroke();
            }
          }
        }
      }
    };

    // Main Animation Loop
    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < nodesArray.length; i++) {
        nodesArray[i].update();
      }
      connectNodes();
    };

    handleResize();
    animate();

    const themeObserver = new MutationObserver(() => {
      initNodes();
    });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseout', handleMouseLeave);
      window.removeEventListener('resize', handleResize);
      themeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const user = await login(username, password);
      toast.success(`Welcome back, ${user.fullName}!`);
      
      // Redirect based on role
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/teacher');
      }
    } catch (err) {
      console.error(err);
      let errMsg = err.message || '';
      if (errMsg.includes('LdapErr') || errMsg.includes('52e')) {
        toast.error('Wrong Username or Password');
      } else {
        toast.error(errMsg || 'Authentication failed. Please check credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 70px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: 'var(--bg-dark)'
    }}>
      <canvas ref={canvasRef} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1 }} />
      
      <main className="login-wrapper">
        <div className="header">
          <Link to="/" style={{ display: 'inline-block', cursor: 'pointer' }}>
            <img 
              src={isDark ? '/logo.svg' : '/logo-black.svg'} 
              alt="VidyaGyan Logo" 
              style={{ height: '48px', width: 'auto', objectFit: 'contain', marginBottom: '16px' }}
            />
          </Link>
          <h1>Activity Portal</h1>
          <p>Authenticate to access your workspace</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <input 
              type="text" 
              id="username" 
              placeholder="Username" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required 
            />
            <svg className="icon" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>

          <div className="input-group">
            <input 
              type={showPassword ? "text" : "password"} 
              id="password" 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required 
            />
            <svg className="icon" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <button 
              type="button" 
              className="toggle-password" 
              id="toggleBtn" 
              onClick={() => setShowPassword(prev => !prev)}
            >
              {showPassword ? (
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px', stroke: 'currentColor' }}>
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                  <line x1="1" y1="1" x2="23" y2="23"></line>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px', stroke: 'currentColor' }}>
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                  <circle cx="12" cy="12" r="3"></circle>
                </svg>
              )}
            </button>
          </div>



          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </main>

      <style>{`
        .login-wrapper {
          position: relative;
          z-index: 2;
          width: 100%;
          max-width: 420px;
          padding: 40px;
          background: var(--bg-surface);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid var(--border);
          border-radius: 16px;
          box-shadow: var(--shadow-lg);
          pointer-events: auto;
        }

        .header {
          text-align: center;
          margin-bottom: 32px;
        }

        .header h1 {
          font-size: 1.75rem;
          font-weight: 600;
          letter-spacing: -0.02em;
          margin-bottom: 8px;
          color: var(--text-primary);
        }

        .header p {
          font-size: 0.9rem;
          color: var(--text-secondary);
          font-weight: 300;
        }

        .input-group {
          position: relative;
          margin-bottom: 24px;
        }

        .input-group svg.icon {
          position: absolute;
          left: 16px;
          top: 50%;
          transform: translateY(-50%);
          width: 20px;
          height: 20px;
          stroke: var(--text-muted);
          transition: stroke 0.3s ease;
          pointer-events: none;
        }

        .input-group input {
          width: 100%;
          padding: 16px 16px 16px 48px;
          font-family: inherit;
          font-size: 0.95rem;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: var(--bg-surface-elevated);
          color: var(--text-primary);
          outline: none;
          transition: all 0.3s ease;
        }

        .input-group input:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 4px var(--primary-glow);
        }

        .input-group input:focus + svg.icon {
          stroke: var(--primary);
        }

        .toggle-password {
          position: absolute;
          right: 16px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          transition: color 0.2s;
        }

        .toggle-password:hover {
          color: var(--text-primary);
        }

        .form-options {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 32px;
          font-size: 0.85rem;
          color: var(--text-secondary);
        }

        .checkbox-group {
          display: flex;
          align-items: center;
          gap: 8px;
          color: var(--text-secondary);
          cursor: pointer;
        }

        .checkbox-group input {
          accent-color: var(--primary);
        }

        .forgot-link {
          color: var(--text-primary);
          text-decoration: none;
          font-weight: 500;
          transition: opacity 0.2s;
        }

        .forgot-link:hover {
          opacity: 0.7;
        }

        .btn-submit {
          width: 100%;
          padding: 16px;
          font-size: 1rem;
          font-weight: 600;
          color: #ffffff;
          background-color: var(--primary);
          border: none;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 10px 20px var(--primary-glow);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .btn-submit:hover {
          background-color: var(--primary-hover);
          transform: translateY(-2px);
          box-shadow: 0 15px 30px var(--primary-glow);
        }

        .btn-submit:disabled {
          opacity: 0.7;
          cursor: not-allowed;
          transform: none;
        }

        @media (max-width: 480px) {
          .login-wrapper {
            padding: 32px 24px;
            width: 90%;
            border-radius: 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default LoginPage;
