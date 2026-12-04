import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { Eye, Edit, Trash2, CheckCircle, XCircle, Unlock, Lock, Loader2, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const AllReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchReports = async () => {
    try {
      const res = await api.get('/reports');
      setReports(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load activity reports database');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleToggleEdit = async (id, currentUnlocked) => {
    try {
      await api.patch(`/reports/${id}/toggle-edit`);
      toast.success(`Report editing ${!currentUnlocked ? 'unlocked' : 'locked'}`);
      fetchReports();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update edit lock status');
    }
  };

  const handleTogglePublish = async (id, currentStatus) => {
    try {
      if (currentStatus === 'published') {
        await api.patch(`/reports/${id}/unpublish`);
        toast.success('Report reverted to submitted state');
      } else {
        await api.patch(`/reports/${id}/publish`);
        toast.success('Report published successfully');
      }
      fetchReports();
    } catch (err) {
      console.error(err);
      toast.error('Failed to toggle publish status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this activity report? This will also delete all uploaded files.')) {
      return;
    }

    try {
      await api.delete(`/reports/${id}`);
      toast.success('Report deleted successfully');
      fetchReports();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete report');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'published': return <span className="badge badge-published">Published</span>;
      case 'submitted': return <span className="badge badge-submitted">Submitted</span>;
      default: return <span className="badge badge-draft">Draft</span>;
    }
  };

  const filteredReports = reports
    .filter(report => {
      if (activeTab === 'published' && report.status !== 'published') return false;
      if (activeTab === 'unpublished' && report.status === 'published') return false;
      if (activeTab === 'locked' && report.editingUnlocked) return false;
      if (activeTab === 'unlocked' && !report.editingUnlocked) return false;
      
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const activityName = report.activityName?.toLowerCase() || '';
        const teacherName = (Array.isArray(report.teacherIncharge) 
          ? report.teacherIncharge.map(t => t.name).join(' ') 
          : report.teacherIncharge?.name || '').toLowerCase();
        
        if (!activityName.includes(query) && !teacherName.includes(query)) {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt || b.dateFrom) - new Date(a.createdAt || a.dateFrom));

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
        <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Manage Activity Reports</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Overview of all teacher and system activity reports.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px', borderBottom: '1px solid var(--border)', paddingBottom: '16px' }}>
        <div style={{ position: 'relative', maxWidth: '400px' }}>
          <span style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
            <Search size={18} />
          </span>
          <input
            type="text"
            className="glass-input"
            style={{ width: '100%', paddingLeft: '48px', borderRadius: '12px', fontSize: '0.95rem' }}
            placeholder="Search by activity name or teacher..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {['all', 'published', 'unpublished', 'locked', 'unlocked'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: activeTab === tab ? 'var(--primary)' : 'transparent',
              color: activeTab === tab ? '#fff' : 'var(--text-secondary)',
              border: activeTab === tab ? 'none' : '1px solid var(--border)',
              padding: '8px 16px',
              borderRadius: '20px',
              cursor: 'pointer',
              fontWeight: 600,
              textTransform: 'capitalize',
              fontSize: '0.85rem',
              transition: 'all 0.2s'
            }}
          >
            {tab}
          </button>
        ))}
        </div>
      </div>

      {reports.length === 0 ? (
        <div className="glass" style={{ padding: '48px', textAlign: 'center', borderRadius: '16px' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No reports have been submitted yet.</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="glass" style={{ padding: '48px', textAlign: 'center', borderRadius: '16px' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No reports found in this category.</p>
        </div>
      ) : (
        <div className="glass-card" style={{ overflowX: 'auto', borderRadius: '12px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', background: 'rgba(255,255,255,0.02)' }}>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Activity Name</th>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Teacher</th>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Editing Lock</th>
                <th style={{ padding: '16px 20px', fontWeight: 600 }}>Publishing</th>
                <th style={{ padding: '16px 20px', fontWeight: 600, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map(report => (
                <tr key={report._id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s' }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.01)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '16px 20px', fontWeight: 600 }}>{report.activityName}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 500 }}>
                        {Array.isArray(report.teacherIncharge) 
                          ? report.teacherIncharge.map(t => t.name).join(', ')
                          : report.teacherIncharge?.name}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Submitted By: {report.createdBy?.fullName}</span>
                    </div>
                  </td>
                  <td style={{ padding: '16px 20px' }}>{getStatusBadge(report.status)}</td>
                  <td style={{ padding: '16px 20px' }}>
                    {report.status !== 'draft' ? (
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
                        {report.editingUnlocked ? 'Unlocked (Teacher can edit)' : 'Locked'}
                      </button>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>Draft (Editable)</span>
                    )}
                  </td>
                  <td style={{ padding: '16px 20px' }}>
                    {report.status !== 'draft' ? (
                      <button 
                        onClick={() => handleTogglePublish(report._id, report.status)}
                        className={`btn ${report.status === 'published' ? 'btn-secondary' : 'btn-success'}`}
                        style={{
                          padding: '6px 10px',
                          fontSize: '0.75rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        {report.status === 'published' ? <XCircle size={12} /> : <CheckCircle size={12} />}
                        {report.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>Draft (Cannot Publish)</span>
                    )}
                  </td>
                  <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <Link to={`/admin/reports/${report._id}`} className="btn btn-secondary" style={{ padding: '6px 8px', fontSize: '0.75rem' }}>
                        <Eye size={12} />
                      </Link>
                      
                      <Link to={`/admin/reports/${report._id}/edit`} className="btn btn-secondary" style={{ padding: '6px 8px', fontSize: '0.75rem', color: 'var(--primary)' }}>
                        <Edit size={12} />
                      </Link>

                      <button onClick={() => handleDelete(report._id)} className="btn btn-danger" style={{ padding: '6px 8px', fontSize: '0.75rem' }}>
                        <Trash2 size={12} />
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
  );
};

export default AllReports;
