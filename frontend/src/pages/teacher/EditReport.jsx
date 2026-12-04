import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../utils/api';
import ReportForm from '../../components/ReportForm';
import { Loader2, Lock, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const EditReport = () => {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await api.get(`/reports/${id}`);
        setReport(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load report data');
        navigate('/teacher/reports');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id, navigate]);

  const handleFormSubmit = async (formData, status) => {
    setSubmitting(true);
    try {
      await api.put(`/reports/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success(status === 'draft' ? 'Draft updated successfully!' : 'Report submitted to Admin!');
      navigate('/teacher/reports');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to update report');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    );
  }

  // Double security check on frontend (backend also enforces this)
  const isLocked = report.status !== 'draft' && !report.editingUnlocked;

  if (isLocked) {
    return (
      <div style={{ padding: '24px' }}>
        <div className="glass-card" style={{ padding: '40px', textAlign: 'center', maxWidth: '500px', margin: '40px auto' }}>
          <div style={{
            display: 'inline-flex',
            padding: '16px',
            background: 'rgba(239, 68, 68, 0.1)',
            borderRadius: '50%',
            color: 'var(--danger)',
            marginBottom: '20px'
          }}>
            <Lock size={36} />
          </div>
          <h2 style={{ marginBottom: '12px' }}>Report is Locked</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '24px' }}>
            This report has already been submitted to the administration. You can no longer edit this report unless the Administrator unlocks it.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <Link to="/teacher/reports" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <ArrowLeft size={16} /> Back to Reports
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Link to="/teacher/reports" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Edit Activity Report</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Modify and update your submitted details.
          </p>
        </div>
      </div>

      <ReportForm initialData={report} onSubmit={handleFormSubmit} loading={submitting} />
    </div>
  );
};

export default EditReport;
