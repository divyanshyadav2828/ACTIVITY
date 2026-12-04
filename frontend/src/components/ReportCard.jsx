import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, User, Users, Lock, Unlock, Edit, Eye } from 'lucide-react';

const ReportCard = ({ report, isAdmin = false, onToggleEdit, onPublish }) => {
  const getStatusBadge = (status) => {
    switch (status) {
      case 'published': return <span className="badge badge-published">Published</span>;
      case 'submitted': return <span className="badge badge-submitted">Submitted</span>;
      default: return <span className="badge badge-draft">Draft</span>;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const isEditable = () => {
    if (isAdmin) return true;
    return report.status === 'draft' || report.editingUnlocked;
  };

  const detailsPath = isAdmin 
    ? `/admin/reports/${report._id}` 
    : `/teacher/reports/${report._id}`;

  const editPath = isAdmin 
    ? `/admin/reports/${report._id}/edit` 
    : `/teacher/reports/${report._id}/edit`;

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '12px' }}>
          {getStatusBadge(report.status)}
          
          {!isAdmin && report.status !== 'draft' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: report.editingUnlocked ? 'var(--accent)' : 'var(--text-muted)' }}>
              {report.editingUnlocked ? <Unlock size={12} /> : <Lock size={12} />}
              {report.editingUnlocked ? 'Editing Unlocked' : 'Locked'}
            </div>
          )}
        </div>

        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '8px', lineHeight: '1.4' }}>
          {report.activityName}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={14} color="var(--primary)" />
            <span>{formatDate(report.dateFrom)} — {formatDate(report.dateTo)}</span>
          </div>

          {((Array.isArray(report.teacherIncharge) && report.teacherIncharge.length > 0) || (!Array.isArray(report.teacherIncharge) && report.teacherIncharge?.name)) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} color="var(--primary)" />
              <span>
                {Array.isArray(report.teacherIncharge) 
                  ? report.teacherIncharge.map(t => t.name).join(', ')
                  : report.teacherIncharge?.name}
              </span>
            </div>
          )}

          {report.totalStudents > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={14} color="var(--primary)" />
              <span>{report.totalStudents} Students</span>
            </div>
          )}
        </div>
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: '8px',
        borderTop: '1px solid var(--border)',
        paddingTop: '12px',
        marginTop: '12px'
      }}>
        <Link to={detailsPath} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Eye size={12} /> View
        </Link>

        {isEditable() && (
          <Link to={editPath} className="btn btn-primary" style={{ padding: '6px 10px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--primary)' }}>
            <Edit size={12} /> Edit
          </Link>
        )}
      </div>
    </div>
  );
};

export default ReportCard;
