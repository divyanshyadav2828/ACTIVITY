import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { Calendar, User, Users, Search, BookOpen, Loader2, Sparkles, LayoutDashboard } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import InteractiveBackground from '../components/InteractiveBackground';

const PublicPortal = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchPublished = async () => {
      try {
        const res = await api.get('/public/reports');
        setReports(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load published activity reports');
      } finally {
        setLoading(false);
      }
    };
    fetchPublished();
  }, []);

  const filteredReports = reports.filter(r => 
    r.activityName.toLowerCase().includes(search.toLowerCase()) ||
    (Array.isArray(r.teacherIncharge) 
      ? r.teacherIncharge.some(t => t.name.toLowerCase().includes(search.toLowerCase())) 
      : r.teacherIncharge?.name.toLowerCase().includes(search.toLowerCase())) ||
    r.reportContent.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getPlainText = (htmlContent) => {
    const temp = document.createElement('div');
    temp.innerHTML = htmlContent;
    return temp.textContent || temp.innerText || '';
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    );
  }

  return (
    <>
      <InteractiveBackground />
      <div 
        style={{ minHeight: 'calc(100vh - 70px)', padding: '40px 24px', position: 'relative', overflow: 'hidden' }} 
        className="animate-fade-in"
      >
      
      {/* Branding Hero */}
      <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 48px auto', position: 'relative', zIndex: 2 }}>

        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '16px', letterSpacing: '-0.03em' }}>
          Explore Student Activities & Events
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', lineHeight: '1.6', marginBottom: '32px' }}>
          Stay updated with the latest events, sports meets, academic contests, and extracurricular activities happening across our campuses.
        </p>

        {/* Search Bar */}
        <div style={{ position: 'relative', maxWidth: '500px', margin: '0 auto' }}>
          <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
            <Search size={18} />
          </span>
          <input
            type="text"
            className="glass-input"
            style={{ width: '100%', paddingLeft: '48px', borderRadius: '12px', fontSize: '1rem' }}
            placeholder="Search by activity, teacher, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Reports Grid */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {filteredReports.length === 0 ? (
          <div className="glass-card" style={{ padding: '60px 40px', textAlign: 'center', border: '1px dashed var(--border)' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>
              No published activity reports found. Check back later!
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '28px' }}>
            {filteredReports.map(report => {
              const previewText = getPlainText(report.reportContent);
              const firstImage = report.media?.find(m => m.mimetype.startsWith('image/'));
              
              return (
                <div 
                  key={report._id} 
                  className="glass-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    overflow: 'hidden',
                    height: '100%'
                  }}
                >
                  <div>
                    {/* Event Banner preview if exists */}
                    {firstImage && (
                      <div style={{ width: '100%', height: '180px', overflow: 'hidden', borderBottom: '1px solid var(--border)' }}>
                        <img 
                          src={`${firstImage.path}`} 
                          alt="Banner" 
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                    )}
                    
                    <div style={{ padding: '24px' }}>
                      <h3 style={{ fontSize: '1.25rem', marginBottom: '12px', lineHeight: '1.4' }}>
                        {report.activityName}
                      </h3>

                      <p style={{
                        color: 'var(--text-secondary)',
                        fontSize: '0.9rem',
                        lineHeight: '1.5',
                        marginBottom: '20px',
                        display: '-webkit-box',
                        WebkitLineClamp: '3',
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}>
                        {previewText}
                      </p>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Calendar size={14} color="var(--primary)" />
                          <span>{formatDate(report.dateFrom)} to {formatDate(report.dateTo)}</span>
                        </div>
                        {((Array.isArray(report.teacherIncharge) && report.teacherIncharge.length > 0) || (!Array.isArray(report.teacherIncharge) && report.teacherIncharge?.name)) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <User size={14} color="var(--primary)" />
                            <span>
                              Teachers: {Array.isArray(report.teacherIncharge) 
                                ? report.teacherIncharge.map(t => t.name).join(', ')
                                : report.teacherIncharge?.name}
                            </span>
                          </div>
                        )}
                        {report.totalStudents > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Users size={14} color="var(--primary)" />
                            <span>Participants: {report.totalStudents} Students</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{
                    padding: '16px 24px',
                    borderTop: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    background: 'rgba(255, 255, 255, 0.01)'
                  }}>
                    <Link to={`/report/${report._id}`} className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '0.8rem' }}>
                      Read Full Report
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

    {user && (
        <Link
          to={user.role === 'admin' ? '/admin' : '/teacher'}
          style={{
            position: 'fixed',
            bottom: '30px',
            right: '30px',
            backgroundColor: 'var(--primary)',
            color: 'white',
            borderRadius: '50px',
            padding: '12px 24px',
            boxShadow: '0 10px 25px rgba(88, 101, 242, 0.4)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: '600',
            fontSize: '0.95rem',
            zIndex: 9999,
            transition: 'all 0.2s ease',
            textDecoration: 'none'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 12px 28px rgba(88, 101, 242, 0.5)';
            e.currentTarget.style.backgroundColor = 'var(--primary-hover)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 10px 25px rgba(88, 101, 242, 0.4)';
            e.currentTarget.style.backgroundColor = 'var(--primary)';
          }}
        >
          <LayoutDashboard size={18} />
          Back to Dashboard
        </Link>
      )}
      

    </>
  );
};

export default PublicPortal;
