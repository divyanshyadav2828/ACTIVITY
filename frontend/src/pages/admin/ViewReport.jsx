import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import MediaGallery from '../../components/MediaGallery';
import { ArrowLeft, Calendar, User, Users, FileText, CheckCircle, Eye, Edit, Trash2, ShieldAlert, Lock, Unlock, Loader2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const ViewReport = () => {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [docxLoading, setDocxLoading] = useState(false);
  const navigate = useNavigate();

  const fetchReport = async () => {
    try {
      const res = await api.get(`/reports/${id}`);
      setReport(res.data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load report details');
      navigate('/admin/reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [id]);

  // Load and render Word document in admin report detail view
  useEffect(() => {
    if (report && report.docxFile) {
      const loadDocx = async () => {
        setDocxLoading(true);
        try {
          const fileUrl = `${report.docxFile.path}`;
          const response = await fetch(fileUrl);
          const arrayBuffer = await response.arrayBuffer();
          
          const container = document.getElementById("docx-preview-container");
          if (container) {
            container.innerHTML = ""; // Clear existing
            const { renderAsync } = await import('docx-preview');
            await renderAsync(arrayBuffer, container, container, {
              className: "docx-document",
              inWrapper: false,
              ignoreWidth: true,
              ignoreHeight: true
            });
          }
        } catch (err) {
          console.error("Error loading DOCX preview:", err);
          toast.error("Failed to load Word document preview");
        } finally {
          setDocxLoading(false);
        }
      };
      loadDocx();
    }
  }, [report]);

  const handleToggleEdit = async () => {
    try {
      await api.patch(`/reports/${id}/toggle-edit`);
      toast.success(`Report editing ${!report.editingUnlocked ? 'unlocked' : 'locked'}`);
      fetchReport();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update edit lock status');
    }
  };

  const handleTogglePublish = async () => {
    try {
      if (report.status === 'published') {
        await api.patch(`/reports/${id}/unpublish`);
        toast.success('Report reverted to submitted status');
      } else {
        await api.patch(`/reports/${id}/publish`);
        toast.success('Report published successfully');
      }
      fetchReport();
    } catch (err) {
      console.error(err);
      toast.error('Failed to change publish status');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this report? This will also remove all uploaded media files.')) {
      return;
    }
    try {
      await api.delete(`/reports/${id}`);
      toast.success('Report deleted successfully');
      navigate('/admin/reports');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete report');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'published': return <span className="badge badge-published">Published</span>;
      case 'submitted': return <span className="badge badge-submitted">Submitted</span>;
      default: return <span className="badge badge-draft">Draft</span>;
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
    <div style={{ padding: '24px' }} className="animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifySelf: 'stretch', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/admin/reports" style={{ color: 'var(--text-secondary)' }}>
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '4px' }}>{report.activityName}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
              {getStatusBadge(report.status)}
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Submitted by {report.createdBy?.fullName} ({report.createdBy?.username})
              </span>
            </div>
          </div>
        </div>

        {/* Admin Controls Panel */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {report.status !== 'draft' && (
            <button 
              onClick={handleToggleEdit} 
              className="btn btn-secondary" 
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
            >
              {report.editingUnlocked ? <Lock size={16} /> : <Unlock size={16} />}
              {report.editingUnlocked ? 'Lock Teacher Edit' : 'Unlock Teacher Edit'}
            </button>
          )}

          {report.status !== 'draft' && (
            <button 
              onClick={handleTogglePublish} 
              className={`btn ${report.status === 'published' ? 'btn-secondary' : 'btn-success'}`}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
            >
              {report.status === 'published' ? <XCircle size={16} /> : <CheckCircle size={16} />}
              {report.status === 'published' ? 'Unpublish' : 'Publish Live'}
            </button>
          )}

          <Link to={`/admin/reports/${report._id}/edit`} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
            <Edit size={16} /> Edit
          </Link>

          <button onClick={handleDelete} className="btn btn-danger" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px', alignItems: 'start' }} className="view-grid-mobile">
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} color="var(--primary)" /> Activity Description
          </h3>
          {report.docxFile ? (
            <div style={{ marginTop: '16px' }}>
              {docxLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.95rem', padding: '20px 0' }}>
                  <Loader2 className="animate-spin" size={18} />
                  <span>Rendering Word Document...</span>
                </div>
              )}
              <div 
                id="docx-preview-container" 
                style={{ 
                  border: '1px solid var(--border)', 
                  borderRadius: '8px', 
                  padding: '24px', 
                  backgroundColor: '#ffffff',
                  maxHeight: '800px',
                  overflowY: 'auto',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
                }} 
              />
            </div>
          ) : (
            <div 
              style={{ 
                color: 'var(--text-primary)', 
                lineHeight: '1.7', 
                fontSize: '0.95rem'
              }}
              dangerouslySetInnerHTML={{ __html: report.reportContent }}
            />
          )}

          {report.media && report.media.length > 0 && (
            <>
              <h3 style={{ fontSize: '1.1rem', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginTop: '40px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                Media Attachments
              </h3>
              <MediaGallery media={report.media} />
            </>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Metadata Card */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '16px' }}>Event Details</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <Calendar size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 600 }}>Date Range</div>
                  <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {formatDate(report.dateFrom)} to {formatDate(report.dateTo)}
                  </div>
                </div>
              </div>

              {((Array.isArray(report.teacherIncharge) && report.teacherIncharge.length > 0) || (!Array.isArray(report.teacherIncharge) && report.teacherIncharge?.name)) && (
                <div style={{ display: 'flex', gap: '12px' }}>
                  <User size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Teacher Incharge</div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {Array.isArray(report.teacherIncharge) 
                        ? report.teacherIncharge.map(t => `${t.name} (${t.id.split('@')[0]})`).join(', ')
                        : (report.teacherIncharge ? `${report.teacherIncharge.name} (${report.teacherIncharge.id.split('@')[0]})` : '')}
                    </div>
                  </div>
                </div>
              )}

              {report.totalStudents > 0 && (
                <div style={{ display: 'flex', gap: '12px' }}>
                  <Users size={18} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Attendance</div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {report.totalStudents} Students Listed
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Students List Card */}
          {report.students && report.students.length > 0 && (
            <div className="glass-card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '12px' }}>Students Selected ({report.students.length})</h3>
              <div style={{ 
                maxHeight: '220px', 
                overflowY: 'auto', 
                paddingRight: '4px',
                fontSize: '0.8rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                {report.students.map((student) => (
                  <div key={student.id} style={{
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{student.name}</span>
                    <span style={{ color: 'var(--text-muted)' }}>{student.id.split('@')[0]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .view-grid-mobile {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ViewReport;
