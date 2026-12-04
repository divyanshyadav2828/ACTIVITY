import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import ReportCard from '../../components/ReportCard';
import { PlusCircle, Info, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MyReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, draft, submitted, published

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await api.get('/reports');
        setReports(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load your reports');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const filteredReports = reports.filter(r => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    );
  }

  const tabStyle = (active) => ({
    padding: '8px 16px',
    borderRadius: '6px',
    background: active ? 'var(--primary)' : 'rgba(255,255,255,0.03)',
    border: '1px solid ' + (active ? 'var(--primary)' : 'var(--border)'),
    color: active ? 'white' : 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: 600,
    transition: 'all 0.2s ease'
  });

  return (
    <div style={{ padding: '24px' }} className="animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>My Activity Reports</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            View and manage your draft and submitted activity records.
          </p>
        </div>
        <Link to="/teacher/create" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <PlusCircle size={16} /> New Report
        </Link>
      </div>

      {/* Filters Toolbar */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <button style={tabStyle(filter === 'all')} onClick={() => setFilter('all')}>All ({reports.length})</button>
        <button style={tabStyle(filter === 'draft')} onClick={() => setFilter('draft')}>Drafts ({reports.filter(r=>r.status==='draft').length})</button>
        <button style={tabStyle(filter === 'submitted')} onClick={() => setFilter('submitted')}>Submitted ({reports.filter(r=>r.status==='submitted').length})</button>
        <button style={tabStyle(filter === 'published')} onClick={() => setFilter('published')}>Published ({reports.filter(r=>r.status==='published').length})</button>
      </div>

      {filteredReports.length === 0 ? (
        <div className="glass-card" style={{ padding: '60px 40px', textAlign: 'center', border: '1px dashed var(--border)' }}>
          <Info size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            No reports found matching the selected status filter.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
          {filteredReports.map(report => (
            <ReportCard key={report._id} report={report} />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyReports;
