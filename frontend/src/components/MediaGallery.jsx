import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { Play, Maximize2, X } from 'lucide-react';

const MediaGallery = ({ media }) => {
  const [lightboxIndex, setLightboxIndex] = useState(null);

  if (!media || media.length === 0) {
    return (
      <div style={{
        padding: '24px',
        textAlign: 'center',
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px dashed var(--border)',
        borderRadius: '12px',
        color: 'var(--text-muted)',
        fontSize: '0.9rem'
      }}>
        No media uploaded for this report.
      </div>
    );
  }

  const isVideo = (mimetype) => mimetype?.startsWith('video/');

  return (
    <div>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
        gap: '12px',
        marginTop: '8px'
      }}>
        {media.map((file, idx) => {
          const fileUrl = `${file.path}`;
          const isVid = isVideo(file.mimetype);

          return (
            <div 
              key={idx}
              className="glass-card"
              style={{
                position: 'relative',
                borderRadius: '8px',
                overflow: 'hidden',
                aspectRatio: '1',
                cursor: 'pointer',
                border: '1px solid var(--border)'
              }}
              onClick={() => setLightboxIndex(idx)}
            >
              {isVid ? (
                <div style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: '#000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}>
                  <video 
                    src={fileUrl} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.7 }}
                  />
                  <div style={{
                    position: 'absolute',
                    background: 'rgba(88, 101, 242, 0.9)',
                    padding: '8px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white'
                  }}>
                    <Play size={16} fill="white" />
                  </div>
                </div>
              ) : (
                <img 
                  src={fileUrl} 
                  alt={file.originalName}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transition: 'transform 0.3s ease'
                  }}
                  onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
                  onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
                />
              )}
              
              <div style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                padding: '6px',
                fontSize: '0.7rem',
                color: 'white',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {file.originalName}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && ReactDOM.createPortal(
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(8, 11, 17, 0.95)',
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px'
        }}>
          <button 
            onClick={() => setLightboxIndex(null)}
            title="Close Preview"
            style={{
              position: 'absolute',
              top: '24px',
              right: '24px',
              background: 'rgba(255, 255, 255, 0.08)',
              border: 'none',
              padding: '10px',
              borderRadius: '50%',
              cursor: 'pointer',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.8)';
              e.currentTarget.style.transform = 'scale(1.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <X size={24} />
          </button>

          <div style={{ maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            {isVideo(media[lightboxIndex].mimetype) ? (
              <video 
                src={`${media[lightboxIndex].path}`} 
                controls 
                autoPlay
                style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
            ) : (
              <img 
                src={`${media[lightboxIndex].path}`} 
                alt={media[lightboxIndex].originalName}
                style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}
              />
            )}
            <div style={{ 
              marginTop: '16px', 
              color: 'white', 
              fontWeight: 600, 
              fontSize: '1.05rem',
              textAlign: 'center',
              textShadow: '0 2px 4px rgba(0,0,0,0.8)',
              maxWidth: '600px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {media[lightboxIndex].originalName}
            </div>
            <div style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '0.8rem', marginTop: '4px', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
              {(media[lightboxIndex].size / (1024 * 1024)).toFixed(2)} MB
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default MediaGallery;
