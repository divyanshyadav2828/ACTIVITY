import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import MediaGallery from '../components/MediaGallery';
import { ArrowLeft, Calendar, User, Users, FileText, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import InteractiveBackground from '../components/InteractiveBackground';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const applyPageBreaks = (container, pxPageHeight, isFirstCall = true) => {
  if (isFirstCall) {
    // First, remove any existing spacers we might have added
    const existingSpacers = container.querySelectorAll('.pdf-page-spacer');
    existingSpacers.forEach(s => s.remove());
  }

  const getElements = (el) => {
    const list = [];
    const walk = (node) => {
      if (node.classList?.contains('pdf-page-spacer')) {
        return;
      }
      const tagName = node.tagName?.toLowerCase();
      if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'tr', 'img', 'blockquote'].includes(tagName)) {
        list.push(node);
      } else {
        if (node.children && node.children.length > 0) {
          for (let i = 0; i < node.children.length; i++) {
            walk(node.children[i]);
          }
        } else if (tagName === 'div' && node.innerText && node.innerText.trim()) {
          list.push(node);
        }
      }
    };
    walk(el);
    return list;
  };

  const elements = getElements(container);
  const containerRect = container.getBoundingClientRect();
  const containerTop = containerRect.top;

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const rect = el.getBoundingClientRect();
    const elTop = rect.top - containerTop;
    const elBottom = rect.bottom - containerTop;
    const elHeight = rect.height;

    const startPage = Math.floor(elTop / pxPageHeight);
    const endPage = Math.floor(elBottom / pxPageHeight);

    if (startPage !== endPage && elHeight < pxPageHeight) {
      const spacerHeight = (startPage + 1) * pxPageHeight - elTop;
      let spacer;

      if (el.tagName?.toLowerCase() === 'tr') {
        spacer = document.createElement('tr');
        spacer.className = 'pdf-page-spacer';
        const td = document.createElement('td');
        td.colSpan = el.cells?.length || 10;
        td.style.height = `${spacerHeight}px`;
        td.style.border = 'none';
        td.style.padding = '0';
        td.style.margin = '0';
        spacer.appendChild(td);
      } else if (el.tagName?.toLowerCase() === 'li') {
        spacer = document.createElement('li');
        spacer.className = 'pdf-page-spacer';
        spacer.style.height = `${spacerHeight}px`;
        spacer.style.listStyleType = 'none';
        spacer.style.border = 'none';
        spacer.style.padding = '0';
        spacer.style.margin = '0';
      } else {
        spacer = document.createElement('div');
        spacer.className = 'pdf-page-spacer';
        spacer.style.height = `${spacerHeight}px`;
        spacer.style.width = '100%';
        spacer.style.clear = 'both';
      }

      el.parentNode.insertBefore(spacer, el);
      applyPageBreaks(container, pxPageHeight, false);
      return;
    }
  }
};

const PublicReportDetail = () => {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [docxLoading, setDocxLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [logoBase64, setLogoBase64] = useState('');
  const [watermarkBase64, setWatermarkBase64] = useState('');
  const navigate = useNavigate();

  const downloadPDF = async () => {
    setDownloading(true);
    const toastId = toast.loading('Generating high-quality PDF report...');
    try {
      // If Word document report, copy the parsed preview layout into the print template first
      if (report && report.docxFile) {
        const docxPreview = document.getElementById("docx-preview-container");
        const pdfDocx = document.getElementById("pdf-docx-container");
        if (docxPreview && pdfDocx) {
          pdfDocx.innerHTML = docxPreview.innerHTML;
        }
      }

      const element = document.getElementById('pdf-print-template');
      if (!element) {
        toast.error('Report content not found');
        return;
      }

      // Apply dynamic page breaks to prevent elements from cutting off
      applyPageBreaks(element, 1200);

      // Force the template height to be a multiple of 1200px (one full page height in pixels)
      // to ensure the watermark overlay is not cut off on the last page.
      const currentHeight = element.offsetHeight;
      const targetHeight = Math.ceil(currentHeight / 1200) * 1200;
      element.style.minHeight = `${targetHeight}px`;

      const canvas = await html2canvas(element, {
        scale: 2, // High resolution
        useCORS: true // Handle cross-origin images served from port 5000
      });

      // Remove the page spacers and min-height after canvas is generated
      element.style.minHeight = '';
      const spacers = element.querySelectorAll('.pdf-page-spacer');
      spacers.forEach(s => s.remove());

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 190; // margin boundaries
      const pageHeight = 285;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 10;

      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight + 10;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Media gallery pages are intentionally excluded from the public download.

      pdf.save(`${report.activityName.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'report'}.pdf`);
      toast.success('Report PDF downloaded successfully!', { id: toastId });
    } catch (err) {
      console.error('Error generating PDF:', err);
      toast.error('Failed to generate PDF. Please try again.', { id: toastId });
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await api.get(`/public/reports/${id}`);
        setReport(res.data);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load report details or report is not published');
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [id, navigate]);

  useEffect(() => {
    // Preload Header Logo (with text)
    fetch('/logo-black.svg')
      .then(res => res.text())
      .then(text => {
        let svgText = text;
        if (!svgText.includes('width=')) {
          svgText = svgText.replace('<svg ', '<svg width="525" height="297" ');
        }
        const b64 = btoa(unescape(encodeURIComponent(svgText)));
        setLogoBase64(`data:image/svg+xml;base64,${b64}`);
      })
      .catch(err => console.error('Error preloading logo for PDF:', err));

    // Preload Watermark Logo (icon only)
    fetch('/logo-watermark.svg')
      .then(res => res.text())
      .then(text => {
        const b64 = btoa(unescape(encodeURIComponent(text)));
        setWatermarkBase64(`data:image/svg+xml;base64,${b64}`);
      })
      .catch(err => console.error('Error preloading watermark for PDF:', err));
  }, []);

  // Load and render Word document in public detail view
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

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary)" />
      </div>
    );
  }

  return (
    <>
      <InteractiveBackground />
      <div style={{
        minHeight: 'calc(100vh - 70px)',
        padding: '40px 24px',
        position: 'relative',
        overflow: 'hidden'
      }} className="animate-fade-in">

      <div id="report-to-pdf" style={{ maxWidth: '1000px', margin: '0 auto', position: 'relative', zIndex: 2 }}>

        <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <Link to="/" className="no-print" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '16px' }}>
              <ArrowLeft size={16} /> Back to Activity Portal
            </Link>
            <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '8px', letterSpacing: '-0.02em' }}>
              {report.activityName}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Published under Vidyagyan Activity Records. Managed by {report.createdBy?.fullName}
            </p>
          </div>
          <button
            onClick={downloadPDF}
            className="btn btn-primary no-print"
            disabled={downloading}
            style={{ padding: '10px 18px', fontSize: '0.9rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {downloading ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                Downloading...
              </>
            ) : (
              'Download Report .PDF'
            )}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '28px', alignItems: 'start' }} className="public-grid-mobile">
          <div className="glass-card" style={{ padding: '32px' }}>
            <h3 style={{ fontSize: '1.2rem', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={20} color="var(--primary)" /> Activity Description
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
                    maxHeight: '600px',
                    overflowY: 'auto',
                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.02)'
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  color: 'var(--text-primary)',
                  lineHeight: '1.8',
                  fontSize: '1rem',
                  wordBreak: 'break-word',
                  maxHeight: '600px',
                  overflowY: 'auto',
                  paddingRight: '8px'
                }}
                dangerouslySetInnerHTML={{ __html: report.reportContent }}
              />
            )}

            {report.media && report.media.length > 0 && (
              <>
                <h3 style={{ fontSize: '1.2rem', borderBottom: '1px solid var(--border)', paddingBottom: '12px', marginTop: '48px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  Event Media Gallery
                </h3>
                <MediaGallery media={report.media} />
              </>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Quick stats panel */}
            <div className="glass-card" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '1rem', marginBottom: '20px', fontWeight: 700 }}>Activity Information</h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <Calendar size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Date of Event</div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {formatDate(report.dateFrom)} to {formatDate(report.dateTo)}
                    </div>
                  </div>
                </div>

                {((Array.isArray(report.teacherIncharge) && report.teacherIncharge.length > 0) || (!Array.isArray(report.teacherIncharge) && report.teacherIncharge?.name)) && (
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <User size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>Teacher Incharge</div>
                      <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {Array.isArray(report.teacherIncharge)
                          ? report.teacherIncharge.map(t => t.name).join(', ')
                          : report.teacherIncharge?.name}
                      </div>
                    </div>
                  </div>
                )}

                {report.totalStudents > 0 && (
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <Users size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 600 }}>Students Registered</div>
                      <div style={{ color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {report.totalStudents} Students participated
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Students attendance roster */}
            {report.students && report.students.length > 0 && (
              <div className="glass-card" style={{ padding: '24px' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '16px', fontWeight: 700 }}>Participating Students</h3>
                <div style={{
                  maxHeight: '300px',
                  overflowY: 'auto',
                  paddingRight: '4px',
                  fontSize: '0.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  {report.students.map((student) => (
                    <div key={student.id} style={{
                      padding: '10px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between'
                    }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{student.name}</span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{student.id.split('@')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Hidden PDF Print Template */}
      <div
        id="pdf-print-template"
        style={{
          position: 'absolute',
          left: '-9999px',
          top: 0,
          width: '800px',
          padding: '50px',
          backgroundColor: '#ffffff',
          color: '#111111',
          fontFamily: "'Plus Jakarta Sans', -apple-system, sans-serif",
          boxSizing: 'border-box',
          lineHeight: '1.6'
        }}
      >
        <div style={{ position: 'relative', zIndex: 1 }}>
          {/* Header Logo */}
          <div style={{ textAlign: 'center', marginBottom: '40px', borderBottom: '2px solid #eeeeee', paddingBottom: '20px' }}>
            {logoBase64 && (
              <img src={logoBase64} style={{ height: '60px', width: 'auto', marginBottom: '12px' }} alt="VidyaGyan Logo" />
            )}
            <h2 style={{ fontSize: '1.2rem', textTransform: 'uppercase', letterSpacing: '2px', margin: 0, color: '#4f46e5' }}>
              Activity Record Report
            </h2>
          </div>

          {/* Title */}
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: '24px', color: '#000000', lineHeight: '1.3' }}>
            {report.activityName}
          </h1>

          {/* Section: Metadata */}
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '24px', marginBottom: '32px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', color: '#1e293b' }}>
              Activity Details
            </h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.95rem' }}>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '10px 0', fontWeight: 600, color: '#475569', width: '30%' }}>Date of Event</td>
                  <td style={{ padding: '10px 0', color: '#0f172a' }}>
                    {formatDate(report.dateFrom)} to {formatDate(report.dateTo)}
                  </td>
                </tr>
                {((Array.isArray(report.teacherIncharge) && report.teacherIncharge.length > 0) || (!Array.isArray(report.teacherIncharge) && report.teacherIncharge?.name)) && (
                  <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '10px 0', fontWeight: 600, color: '#475569' }}>Teacher(s) Incharge</td>
                    <td style={{ padding: '10px 0', color: '#0f172a' }}>
                      {Array.isArray(report.teacherIncharge)
                        ? report.teacherIncharge.map(t => t.name).join(', ')
                        : report.teacherIncharge?.name}
                    </td>
                  </tr>
                )}
                {report.totalStudents > 0 && (
                  <tr>
                    <td style={{ padding: '10px 0', fontWeight: 600, color: '#475569' }}>Participants</td>
                    <td style={{ padding: '10px 0', color: '#0f172a', fontWeight: 600 }}>
                      {report.totalStudents} Students Registered
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Section: Student Participants */}
          {report.students && report.students.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 700, borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '16px', color: '#000000' }}>
                Participating Students
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {report.students.map((student) => (
                  <div key={student.id} style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.85rem',
                    backgroundColor: '#fafafa'
                  }}>
                    <span style={{ fontWeight: 600, color: '#000000' }}>{student.name}</span>
                    <span style={{ color: '#666' }}>{student.id.split('@')[0]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section: Description / Content */}
          <div style={{ marginBottom: '32px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', marginBottom: '16px', color: '#000000' }}>
              About Report / Description
            </h3>
            {report.docxFile ? (
              <div id="pdf-docx-container" style={{ fontSize: '0.95rem', color: '#000000', lineHeight: '1.8' }} />
            ) : (
              <div
                style={{ fontSize: '0.95rem', color: '#000000', lineHeight: '1.8', wordBreak: 'break-word' }}
                dangerouslySetInnerHTML={{ __html: report.reportContent }}
              />
            )}
          </div>

        </div>

        {/* Centered Watermark overlay (Placed after content with zIndex 10 so it renders ON TOP of white backgrounds) */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          pointerEvents: 'none',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          overflow: 'hidden'
        }}>
          {watermarkBase64 && Array(10).fill(0).map((_, idx) => (
            <div key={idx} style={{
              height: '1200px',
              minHeight: '1200px',
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <img src={watermarkBase64} style={{ width: '1260px', height: '300px', opacity: 0.08 }} alt="Watermark" />
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .watermark {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 80%;
          max-width: 500px;
          opacity: 0.03;
          pointer-events: none;
          z-index: 0;
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .watermark-img {
          content: url('/logo-black.svg');
          width: 100%;
          height: auto;
          object-fit: contain;
        }

        .dark .watermark-img {
          content: url('/logo.svg');
        }

        @media (max-width: 768px) {
          .public-grid-mobile {
            grid-template-columns: 1fr !important;
          }
        }

        @media print {
          .no-print, nav, .btn, a, button {
            display: none !important;
          }
          body, html, #root {
            background: #ffffff !important;
            color: #000000 !important;
          }
          .glass-card {
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            padding: 0 !important;
          }
          .watermark {
            display: flex !important;
            opacity: 0.05 !important;
          }
          .watermark-img {
            content: url('/logo-black.svg') !important;
          }
        }
      `}</style>
    </div>
    </>
  );
};

export default PublicReportDetail;
