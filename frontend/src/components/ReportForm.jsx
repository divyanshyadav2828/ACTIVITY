import React, { useState, useEffect } from 'react';
import Select from 'react-select';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { Upload, X, FileText, CheckCircle, Save, Loader2, AlertCircle } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import mammoth from 'mammoth';

const ReportForm = ({ initialData = null, onSubmit, loading }) => {
  // Helper to get today's date formatted in YYYY-MM-DD
  const getTodayString = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const [activityName, setActivityName] = useState('');
  const [dateFrom, setDateFrom] = useState(getTodayString());
  const [dateTo, setDateTo] = useState(getTodayString());
  const [teacherIncharge, setTeacherIncharge] = useState([]);
  const [students, setStudents] = useState([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [reportContent, setReportContent] = useState('');
  
  // Media files states
  const [existingMedia, setExistingMedia] = useState([]);
  const [newMediaFiles, setNewMediaFiles] = useState([]);
  
  // Docx direct attachment states
  const [selectedDocx, setSelectedDocx] = useState(null);
  const [existingDocx, setExistingDocx] = useState(null);
  
  // Dropdown options
  const [teacherOptions, setTeacherOptions] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [fetchingData, setFetchingData] = useState(false);

  // Handle docx upload and convert to rich text HTML
  const handleDocxImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.docx')) {
      toast.error('Please upload a valid .docx file');
      return;
    }

    const reader = new FileReader();
    const loadToast = toast.loading('Converting DOCX file...');
    
    reader.onload = async (event) => {
      const arrayBuffer = event.target.result;
      try {
        const result = await mammoth.convertToHtml({ arrayBuffer });
        const html = result.value;
        setReportContent(html);
        toast.success('Document imported successfully!', { id: loadToast });
      } catch (err) {
        console.error('Mammoth conversion error:', err);
        toast.error('Failed to convert DOCX. Make sure it is not password protected.', { id: loadToast });
      }
    };

    reader.onerror = () => {
      toast.error('Failed to read the file.', { id: loadToast });
    };

    reader.readAsArrayBuffer(file);
    e.target.value = null;
  };

  // Load teachers and students list from server
  useEffect(() => {
    const fetchData = async () => {
      setFetchingData(true);
      try {
        const [teachersRes, studentsRes] = await Promise.all([
          api.get('/data/teachers'),
          api.get('/data/students')
        ]);

        // Formats for react-select dropdowns
        const tOpts = teachersRes.data.map(t => ({
          value: t.id,
          label: `${t.fullName} (${t.id.split('@')[0]})`,
          fullName: t.fullName
        }));

        const sOpts = studentsRes.data.map(s => ({
          value: s.id,
          label: `${s.fullName} (${s.id.split('@')[0]})`,
          fullName: s.fullName
        }));

        setTeacherOptions(tOpts);
        setStudentOptions(sOpts);

        // Prepopulate if editing
        if (initialData) {
          setActivityName(initialData.activityName || '');
          
          // Format date strings to YYYY-MM-DD
          if (initialData.dateFrom) setDateFrom(initialData.dateFrom.split('T')[0]);
          if (initialData.dateTo) setDateTo(initialData.dateTo.split('T')[0]);
          
          if (initialData.teacherIncharge) {
            const rawTeachers = Array.isArray(initialData.teacherIncharge)
              ? initialData.teacherIncharge
              : [initialData.teacherIncharge];
            const formattedTeachers = rawTeachers.map(t => ({
              value: t.id,
              label: `${t.name} (${t.id.split('@')[0]})`,
              fullName: t.name
            }));
            setTeacherIncharge(formattedTeachers);
          }

          if (initialData.students) {
            const formattedStudents = initialData.students.map(s => ({
              value: s.id,
              label: `${s.name} (${s.id.split('@')[0]})`,
              fullName: s.name
            }));
            setStudents(formattedStudents);
          }

          setTotalStudents(initialData.totalStudents || 0);
          setReportContent(initialData.reportContent || '');
          setExistingMedia(initialData.media || []);
          setExistingDocx(initialData.docxFile || null);
        }
      } catch (err) {
        console.error('Error fetching dropdown lists:', err);
        toast.error('Failed to load teacher or student records');
      } finally {
        setFetchingData(false);
      }
    };

    fetchData();
  }, [initialData]);

  // Sync auto-count of selected students
  useEffect(() => {
    // Only overwrite if it matches the previous count to avoid annoying manual edits override,
    // or if we are creating new report. In general: auto-update count on selection.
    setTotalStudents(students.length);
  }, [students]);

  // Handle files drag & drop / manual select
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    
    // Check files limit (max 20 total including existing)
    const totalCount = existingMedia.length + newMediaFiles.length + files.length;
    if (totalCount > 20) {
      toast.error('Maximum limit is 20 media files per report');
      return;
    }

    // Validate size (10MB image, 100MB video) and filter
    const validatedFiles = [];
    for (const file of files) {
      const isImg = file.type.startsWith('image/');
      const isVid = file.type.startsWith('video/');
      const maxSize = isImg ? 10 * 1024 * 1024 : 100 * 1024 * 1024;
      const sizeLabel = isImg ? '10MB' : '100MB';

      if (!isImg && !isVid) {
        toast.error(`File ${file.name} is not a supported image or video`);
        continue;
      }

      if (file.size > maxSize) {
        toast.error(`File ${file.name} exceeds max limit of ${sizeLabel}`);
        continue;
      }

      validatedFiles.push(file);
    }

    setNewMediaFiles(prev => [...prev, ...validatedFiles]);
  };

  const removeNewFile = (idx) => {
    setNewMediaFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const removeExistingFile = (filename) => {
    setExistingMedia(prev => prev.filter(m => m.filename !== filename));
  };

  const handleFormSubmit = (status) => {
    if (!activityName.trim()) {
      toast.error('Activity name is required');
      return;
    }
    if (!dateFrom || !dateTo) {
      toast.error('Please specify the date range');
      return;
    }
    if (new Date(dateFrom) > new Date(dateTo)) {
      toast.error('Start date cannot be after end date');
      return;
    }
    const hasDocxFile = selectedDocx !== null || existingDocx !== null;
    if (!hasDocxFile && (!reportContent.trim() || reportContent === '<p><br></p>')) {
      toast.error('Please write report description details or upload a Word (.docx) document');
      return;
    }

    // Construct FormData for multipart transfer
    const formData = new FormData();
    formData.append('activityName', activityName);
    formData.append('dateFrom', dateFrom);
    formData.append('dateTo', dateTo);
    formData.append('totalStudents', totalStudents);
    formData.append('reportContent', reportContent);
    formData.append('status', status);

    const teachersArray = teacherIncharge ? (Array.isArray(teacherIncharge) ? teacherIncharge : [teacherIncharge]) : [];
    formData.append('teacherIncharge', JSON.stringify(
      teachersArray.filter(t => t).map(t => ({
        id: t.value,
        name: t.fullName
      }))
    ));

    formData.append('students', JSON.stringify(
      students.map(s => ({
        id: s.value,
        name: s.fullName
      }))
    ));

    // Append list of existing media we want to keep
    const keepNames = existingMedia.map(m => m.filename);
    formData.append('keepMedia', JSON.stringify(keepNames));

    // Append new media files
    newMediaFiles.forEach(file => {
      formData.append('media', file);
    });

    // Handle DOCX direct file upload
    if (selectedDocx) {
      formData.append('media', selectedDocx);
    } else if (!existingDocx) {
      // Direct removal instruction
      formData.append('removeDocx', 'true');
    }

    onSubmit(formData, status);
  };

  const quillModules = {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike', 'blockquote'],
      [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
      ['clean']
    ]
  };

  if (fetchingData) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 0' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
        <span style={{ marginLeft: '12px', color: 'var(--text-secondary)' }}>Loading directory database...</span>
      </div>
    );
  }

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '32px', border: '1px solid var(--border)' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div style={{ gridColumn: 'span 2' }}>
          <label htmlFor="activityName">Activity Name *</label>
          <input
            id="activityName"
            type="text"
            className="glass-input"
            style={{ width: '100%' }}
            placeholder="e.g. Annual Sports Meet 2026"
            value={activityName}
            onChange={(e) => setActivityName(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="dateFrom">Date From *</label>
          <input
            id="dateFrom"
            type="date"
            className="glass-input"
            style={{ width: '100%' }}
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            onClick={(e) => e.target.showPicker()}
            onFocus={(e) => e.target.showPicker()}
          />
        </div>

        <div>
          <label htmlFor="dateTo">Date To *</label>
          <input
            id="dateTo"
            type="date"
            className="glass-input"
            style={{ width: '100%' }}
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            onClick={(e) => e.target.showPicker()}
            onFocus={(e) => e.target.showPicker()}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div>
          <label>Teacher Incharge (Select One or More)</label>
          <Select
            className="react-select-dark"
            classNamePrefix="react-select"
            options={teacherOptions}
            value={teacherIncharge}
            onChange={setTeacherIncharge}
            placeholder="Search & select teachers..."
            isMulti
            closeMenuOnSelect={false}
          />
        </div>

        <div>
          <label htmlFor="totalStudents">Total Number of Students</label>
          <input
            id="totalStudents"
            type="number"
            className="glass-input"
            style={{ width: '100%' }}
            value={totalStudents}
            onChange={(e) => setTotalStudents(Math.max(0, parseInt(e.target.value) || 0))}
          />
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
            Auto-counts selected students, can be overridden.
          </span>
        </div>

        <div style={{ gridColumn: 'span 2' }}>
          <label>Student Names (Multi-Select)</label>
          <Select
            className="react-select-dark"
            classNamePrefix="react-select"
            options={studentOptions}
            value={students}
            onChange={setStudents}
            placeholder="Search and add students..."
            isMulti
            closeMenuOnSelect={false}
          />
        </div>
      </div>

      {/* DOCX Upload & Preview Box */}
      <div style={{
        marginBottom: '24px',
        padding: '16px',
        backgroundColor: 'rgba(88, 101, 242, 0.03)',
        border: '1px dashed var(--border)',
        borderRadius: '12px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600 }}>Word (.docx) Report Document</h4>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Directly upload a Word document to preserve exact styling layouts in the viewer</span>
          </div>
          <div>
            {!selectedDocx && !existingDocx ? (
              <>
                <label 
                  htmlFor="docx-file-upload" 
                  className="btn btn-secondary btn-sm" 
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}
                >
                  <Upload size={14} /> Upload Word Document
                </label>
                <input
                  id="docx-file-upload"
                  type="file"
                  accept=".docx"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      if (!file.name.endsWith('.docx')) {
                        toast.error('Please upload a valid .docx file');
                        return;
                      }
                      setSelectedDocx(file);
                    }
                  }}
                  style={{ display: 'none' }}
                />
              </>
            ) : (
              <button 
                type="button" 
                onClick={() => {
                  setSelectedDocx(null);
                  setExistingDocx(null);
                }}
                className="btn btn-danger btn-sm"
                style={{ padding: '4px 10px', fontSize: '0.75rem' }}
              >
                Remove Word Document
              </button>
            )}
          </div>
        </div>

        {(selectedDocx || existingDocx) && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            padding: '10px 14px',
            borderRadius: '8px',
            marginTop: '12px'
          }}>
            <FileText size={24} color="#2b579a" />
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#0f172a', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                {selectedDocx ? selectedDocx.name : existingDocx.originalName}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                {selectedDocx ? `${(selectedDocx.size / (1024 * 1024)).toFixed(2)} MB` : `${(existingDocx.size / (1024 * 1024)).toFixed(2)} MB`} (Word Document mode active)
              </div>
            </div>
            <div style={{
              fontSize: '0.75rem',
              color: 'var(--primary)',
              backgroundColor: 'rgba(88, 101, 242, 0.08)',
              padding: '2px 8px',
              borderRadius: '4px',
              fontWeight: 600
            }}>
              Active
            </div>
          </div>
        )}
      </div>

      <div style={{ marginBottom: '24px', opacity: (selectedDocx || existingDocx) ? 0.5 : 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <label style={{ margin: 0 }}>
            Activity Report Details {(selectedDocx || existingDocx) ? '(Bypassed by Word Document)' : '*'}
          </label>
        </div>
        <ReactQuill
          theme="snow"
          value={reportContent}
          onChange={setReportContent}
          modules={quillModules}
          readOnly={selectedDocx !== null || existingDocx !== null}
          placeholder={(selectedDocx || existingDocx) ? "A Word document is attached. Text editing is bypassed." : "Describe the activity, outcomes, key achievements..."}
        />
      </div>

      {/* Media Upload Section */}
      <div style={{ marginBottom: '32px' }}>
        <label>Media Upload (Images max 10MB each, Videos max 100MB each, Max 20 total)</label>
        
        <div style={{
          border: '2px dashed var(--border)',
          borderRadius: '8px',
          padding: '24px',
          textAlign: 'center',
          cursor: 'pointer',
          background: 'rgba(255,255,255,0.01)',
          position: 'relative'
        }}
        onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--primary)'}
        onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
        >
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              opacity: 0,
              cursor: 'pointer'
            }}
            onChange={handleFileChange}
          />
          <Upload size={32} color="var(--text-secondary)" style={{ marginBottom: '8px' }} />
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Click or drag files here to upload images or videos
          </p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Supported formats: JPG, PNG, GIF, WEBP, HEIC, MP4, MOV, WEBM
          </p>
        </div>

        {/* Display existing media */}
        {existingMedia.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Existing Media:</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
              {existingMedia.map((file, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  fontSize: '0.8rem'
                }}>
                  <FileText size={14} color="var(--accent)" />
                  <span style={{ color: 'var(--text-primary)' }}>{file.originalName}</span>
                  <button type="button" onClick={() => removeExistingFile(file.filename)} style={{
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'inline-flex'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Display newly selected media */}
        {newMediaFiles.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>New Uploads to Add:</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
              {newMediaFiles.map((file, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  background: 'rgba(88, 101, 242, 0.1)',
                  border: '1px solid rgba(88, 101, 242, 0.25)',
                  fontSize: '0.8rem'
                }}>
                  <FileText size={14} color="var(--primary)" />
                  <span style={{ color: 'var(--text-primary)' }}>{file.name}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({(file.size / (1024 * 1024)).toFixed(2)} MB)</span>
                  <button type="button" onClick={() => removeNewFile(idx)} style={{
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'inline-flex'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Form Submission Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: '12px',
        borderTop: '1px solid var(--border)',
        paddingTop: '20px'
      }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => handleFormSubmit('draft')}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          {loading ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
          Save as Draft
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => handleFormSubmit('submitted')}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          {loading ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle size={16} />}
          Submit Report
        </button>
      </div>
    </div>
  );
};

export default ReportForm;
