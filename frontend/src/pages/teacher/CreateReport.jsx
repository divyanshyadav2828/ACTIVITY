import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import ReportForm from '../../components/ReportForm';
import toast from 'react-hot-toast';

const CreateReport = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleFormSubmit = async (formData, status) => {
    setLoading(true);
    try {
      await api.post('/reports', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success(status === 'draft' ? 'Draft saved successfully!' : 'Report submitted to Admin!');
      navigate('/teacher/reports');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>Create Activity Report</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Document your event. Keep as a draft or submit directly for approval.
        </p>
      </div>

      <ReportForm onSubmit={handleFormSubmit} loading={loading} />
    </div>
  );
};

export default CreateReport;
