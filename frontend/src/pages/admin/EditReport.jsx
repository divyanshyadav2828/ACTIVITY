import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../utils/api';
import ReportForm from '../../components/ReportForm';
import { Loader2, ArrowLeft } from 'lucide-react';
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
        navigate('/admin/reports');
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
      toast.success(status === 'draft' ? 'Draft updated successfully!' : 'Report updated & saved!');
      navigate('/admin/reports');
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

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Link to="/admin/reports" style={{ color: 'var(--text-secondary)' }}>
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Admin Edit Activity Report</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Modify any report. Your changes will save and retain status.
          </p>
        </div>
      </div>

      <ReportForm initialData={report} onSubmit={handleFormSubmit} loading={submitting} />
    </div>
  );
};

export default EditReport;
