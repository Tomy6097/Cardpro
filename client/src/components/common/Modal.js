import React, { useEffect } from 'react';
import ReactDOM from 'react-dom';

const Modal = ({ isOpen, onClose, title, children, width = '520px', footer }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return ReactDOM.createPortal(
    <>
      {/* Backdrop — covers entire viewport including sidebar */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          zIndex: 9998,
          background: 'rgba(26,10,0,0.55)',
          backdropFilter: 'blur(4px)',
        }}
      />

      {/* Modal — centered on full viewport */}
      <div style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '48px',
        paddingLeft: '16px',
        paddingRight: '16px',
        paddingBottom: '16px',
        overflowY: 'auto',
        pointerEvents: 'none',
      }}>
        <div
          onClick={e => e.stopPropagation()}
          style={{
            pointerEvents: 'all',
            width: `min(${width}, calc(100vw - 32px))`,
            maxHeight: 'calc(100vh - 80px)',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--white)',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 24px 60px rgba(26,10,0,0.3)',
            animation: 'modalIn 0.18s ease',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid var(--border-light)',
            flexShrink: 0,
          }}>
            <h3 style={{
              fontFamily: 'Poppins', fontSize: '15px', fontWeight: 600,
              color: 'var(--primary-dark)', margin: 0,
            }}>
              {title}
            </h3>
            <button onClick={onClose} style={{
              background: 'var(--cream-dark)', border: 'none', cursor: 'pointer',
              width: '28px', height: '28px', borderRadius: '6px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-secondary)',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {/* Scrollable body */}
          <div style={{
            padding: '16px 20px',
            overflowY: 'auto',
            flex: 1,
            minHeight: 0,
          }}>
            {children}
          </div>

          {/* Footer */}
          {footer && (
            <div style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--border-light)',
              display: 'flex', gap: '10px', justifyContent: 'flex-end',
              flexShrink: 0,
              background: 'var(--white)',
            }}>
              {footer}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: translateY(-16px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </>,
    document.body
  );
};

export default Modal;
