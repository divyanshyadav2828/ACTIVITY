import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import ReportCard from '../../components/ReportCard';
import { PlusCircle, FileText, CheckSquare, Globe, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await api.get('/reports');
        setReports(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load reports overview');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const getStats = () => {
    const stats = { draft: 0, submitted: 0, published: 0 };
    reports.forEach(r => {
      if (stats[r.status] !== undefined) {
        stats[r.status]++;
      }
    });
    return stats;
  };

  const stats = getStats();

  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (hrs < 12) return 'Good morning';
    if (hrs < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }} className="animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>
            {getGreeting()}, {user?.fullName || 'Teacher'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Manage and submit your school activity reports.
          </p>
        </div>
        <Link to="/teacher/create" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <PlusCircle size={16} /> Create Activity Report
        </Link>
      </div>

      {/* Stats Counter Rows */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--warning)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Draft Reports</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--warning)' }}>{stats.draft}</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--info)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Submitted (Pending Review)</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--info)' }}>{stats.submitted}</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--success)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Published Reports</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)' }}>{stats.published}</span>
        </div>
      </div>

      <div style={{ marginTop: '40px' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={20} color="var(--primary)" /> Recent Submissions
        </h2>

        {reports.length === 0 ? (
          <div className="glass" style={{ padding: '48px', textAlign: 'center', borderRadius: '16px', border: '1px dashed var(--border)' }}>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>You haven't created any activity reports yet.</p>
            <Link to="/teacher/create" className="btn btn-primary">Create Your First Report</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
            {reports.slice(0, 6).map(report => (
              <ReportCard key={report._id} report={report} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherDashboard;
