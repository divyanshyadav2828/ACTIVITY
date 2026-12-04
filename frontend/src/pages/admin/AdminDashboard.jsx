import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { ShieldAlert, FileText, CheckCircle, Unlock, Lock, Eye, Check, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports');
      setReports(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load admin dashboard stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const getStats = () => {
    const stats = { total: reports.length, draft: 0, submitted: 0, published: 0 };
    reports.forEach(r => {
      if (stats[r.status] !== undefined) {
        stats[r.status]++;
      }
    });
    return stats;
  };

  const handlePublish = async (id) => {
    try {
      await api.patch(`/reports/${id}/publish`);
      toast.success('Report published successfully');
      fetchReports();
    } catch (err) {
      console.error(err);
      toast.error('Failed to publish report');
    }
  };

  const handleToggleEdit = async (id, currentUnlocked) => {
    try {
      await api.patch(`/reports/${id}/toggle-edit`);
      toast.success(`Report editing ${!currentUnlocked ? 'unlocked' : 'locked'}`);
      fetchReports();
    } catch (err) {
      console.error(err);
      toast.error('Failed to change edit lock status');
    }
  };

  const stats = getStats();
  const pendingReports = reports.filter(r => r.status === 'submitted');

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
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>
          {getGreeting()}, {user?.fullName || 'Administrator'}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Overview of all activity submissions. Moderate, edit, and publish reports.
        </p>
      </div>

      {/* Grid of counter panels */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--primary)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Total Submissions</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{stats.total}</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--warning)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Drafts (Saved)</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--warning)' }}>{stats.draft}</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--info)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Submitted (Pending)</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--info)' }}>{stats.submitted}</span>
        </div>

        <div className="glass-card" style={{ padding: '20px', borderLeft: '4px solid var(--success)' }}>
          <h4 style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', marginBottom: '8px' }}>Published Live</h4>
          <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)' }}>{stats.published}</span>
        </div>
      </div>

      {/* Pending reviews table */}
      <div>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={20} color="var(--primary)" /> Awaiting Publication Review ({pendingReports.length})
        </h2>

        {pendingReports.length === 0 ? (
          <div className="glass" style={{ padding: '48px', textAlign: 'center', borderRadius: '16px', border: '1px dashed var(--border)' }}>
            <CheckCircle size={32} color="var(--success)" style={{ marginBottom: '12px' }} />
            <p style={{ color: 'var(--text-secondary)' }}>All submissions have been reviewed and processed!</p>
          </div>
        ) : (
          <div className="glass-card" style={{ overflowX: 'auto', borderRadius: '12px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                  <th style={{ padding: '16px 20px', fontWeight: 600 }}>Activity Name</th>
                  <th style={{ padding: '16px 20px', fontWeight: 600 }}>Teacher Incharge</th>
                  <th style={{ padding: '16px 20px', fontWeight: 600 }}>Date Submitted</th>
                  <th style={{ padding: '16px 20px', fontWeight: 600 }}>Lock Control</th>
                  <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingReports.map(report => (
                  <tr key={report._id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.01)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '16px 20px', fontWeight: 600 }}>{report.activityName}</td>
                    <td style={{ padding: '16px 20px' }}>
                      {Array.isArray(report.teacherIncharge) 
                        ? report.teacherIncharge.map(t => t.name).join(', ')
                        : report.teacherIncharge?.name}
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)' }}>
                      {new Date(report.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td style={{ padding: '16px 20px' }}>
                      <button 
                        onClick={() => handleToggleEdit(report._id, report.editingUnlocked)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: report.editingUnlocked ? 'var(--accent)' : 'var(--text-secondary)',
                          fontSize: '0.8rem',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          backgroundColor: report.editingUnlocked ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255, 255, 255, 0.05)'
                        }}
                      >
                        {report.editingUnlocked ? <Unlock size={12} /> : <Lock size={12} />}
                        {report.editingUnlocked ? 'Unlocked' : 'Locked'}
                      </button>
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                        <Link to={`/admin/reports/${report._id}`} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>
                          <Eye size={12} /> View
                        </Link>
                        <button onClick={() => handlePublish(report._id)} className="btn btn-success" style={{ padding: '6px 10px', fontSize: '0.75rem' }}>
                          <Check size={12} /> Publish
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
