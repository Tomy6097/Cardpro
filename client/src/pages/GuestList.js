import React, { useState, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { guestsAPI, eventsAPI, cardsAPI, rsvpAPI } from '../api';import toast from 'react-hot-toast';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import Input, { Select } from '../components/common/Input';
import Button from '../components/common/Button';

// Phone validation — Tanzania & international
const validatePhone = (phone) => {
  const clean = phone.replace(/\s/g, '');
  // Tanzania: 255XXXXXXXXX (12 digits) or 07XXXXXXXX / 06XXXXXXXX
  const tzLocal = /^0[67]\d{8}$/.test(clean);
  const tzIntl  = /^255[67]\d{8}$/.test(clean);
  const intl    = /^\+?\d{10,15}$/.test(clean);
  return tzLocal || tzIntl || intl;
};

const ticketOptions = [
  { value: 'Single', label: 'Single' }, { value: 'Double', label: 'Double' },
  { value: 'VIP', label: 'VIP' }, { value: 'VVIP', label: 'VVIP' },
  { value: 'Family', label: 'Family' }, { value: 'Child', label: 'Child' },
];

const emptyForm = { guestName: '', phone: '', email: '', ticketType: 'Single', tableNumber: '', notes: '' };
const emptyEditForm = { guestName: '', phone: '', email: '', ticketType: 'Single', tableNumber: '', notes: '' };

// ─── WhatsApp Share Modal ──────────────────────────────────────────────────
const WhatsAppShareModal = ({ guest, event, onClose }) => {
  const eventId = event?._id || event?.id || '';
  const waKey = `cardpro_wa_template_${eventId}`;
  const savedTemplate = localStorage.getItem(waKey) || '';

  // Build filled message every render based on current guest/event
  const buildMessage = () => {
    if (!guest || !savedTemplate) return savedTemplate || '';
    const guestName = guest.guestName || guest.name || '';
    const venue = event?.venue || '';
    const dressCode = event?.dressCode || event?.dress_code || '';
    const slug = event?.slug || '';
    const eventName = event?.name || '';
    const confirmUrl = slug && guest.verificationCode
      ? `${window.location.origin}/event/${slug}?code=${guest.verificationCode}` : '';
    let dateFmt = '';
    if (event?.date) {
      try { dateFmt = new Date(event.date).toLocaleDateString('sw-TZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); }
      catch { dateFmt = String(event.date); }
    }
    // Replace both {var} and { var } patterns to handle any spacing issues
    return savedTemplate
      .replace(/\{\s*guestName\s*\}/g, guestName)
      .replace(/\{\s*eventName\s*\}/g, eventName)
      .replace(/\{\s*date\s*\}/g, dateFmt)
      .replace(/\{\s*venue\s*\}/g, venue)
      .replace(/\{\s*dressCode\s*\}/g, dressCode)
      .replace(/\{\s*confirmUrl\s*\}/g, confirmUrl)
      .replace(/\{\s*verificationCode\s*\}/g, guest.verificationCode || '');
  };

  // Always recompute when guest changes (no stale useState)
  const filledMessage = buildMessage();

  // Early return AFTER all hooks
  if (!guest) return null;

  const formatPhone = (phone) => {
    if (!phone) return '';
    const clean = phone.replace(/\D/g, '');
    if (clean.startsWith('255')) return clean;
    if (clean.startsWith('0')) return '255' + clean.slice(1);
    return clean;
  };

  const handleShare = () => {
    if (!guest.phone) { alert('Guest has no phone number.'); return; }
    const phone = formatPhone(guest.phone);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(filledMessage)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onClose();
  };

  return ReactDOM.createPortal(
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(26,10,0,0.75)', backdropFilter: 'blur(6px)' }} />
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', pointerEvents: 'none' }}>
        <div onClick={e => e.stopPropagation()} style={{ width: 'min(500px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 40px)', background: 'var(--white)', borderRadius: 'var(--radius-xl)', boxShadow: '0 24px 60px rgba(0,0,0,0.45)', display: 'flex', flexDirection: 'column', overflow: 'hidden', pointerEvents: 'all' }}>
          {/* Header */}
          <div style={{ background: 'linear-gradient(135deg, #075E54, #128C7E)', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              <div>
                <h3 style={{ fontFamily: 'Poppins', fontSize: '15px', fontWeight: 700, color: 'white', margin: 0 }}>WhatsApp — {guest.guestName}</h3>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '12px', margin: '2px 0 0' }}>{guest.phone}</p>
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          {/* Body */}
          <div style={{ padding: '18px', flex: 1, overflowY: 'auto' }}>
            {!savedTemplate ? (
              <div style={{ padding: '20px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 'var(--radius)', fontSize: '13px', color: '#92400E', textAlign: 'center' }}>
                ⚠️ Hakuna template iliyohifadhiwa.<br/>
                Nenda kwenye <strong>Invitation Center → WhatsApp → Custom Text</strong> uandike template yako kwanza.
              </div>
            ) : (
              <>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '8px' }}>
                  📋 Preview ya message itakayotumwa
                </label>
                {/* Read-only preview box */}
                <div style={{
                  background: '#DCF8C6',
                  border: '1px solid #A8D5A2',
                  borderRadius: '12px',
                  borderTopLeftRadius: '2px',
                  padding: '12px 14px',
                  fontSize: '13px',
                  fontFamily: 'Inter',
                  lineHeight: '1.7',
                  color: '#1a1a1a',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}>
                  {filledMessage}
                </div>
                <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '8px 0 0' }}>
                  ✅ Message imejazwa kwa data ya <strong>{guest.guestName}</strong>. Ukibonyeza Share itafungua WhatsApp moja kwa moja.
                </p>
              </>
            )}
          </div>
          {/* Footer */}
          <div style={{ padding: '12px 18px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: '10px', justifyContent: 'flex-end', flexShrink: 0, background: 'var(--white)' }}>
            <button onClick={onClose} style={{ padding: '9px 18px', background: 'var(--cream-dark)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '13px', cursor: 'pointer', color: 'var(--text-secondary)', fontFamily: 'Inter' }}>Cancel</button>
            <button onClick={handleShare} disabled={!filledMessage.trim()} style={{ padding: '9px 22px', background: filledMessage.trim() ? '#25D366' : '#A7F3D0', color: 'white', border: 'none', borderRadius: 'var(--radius)', fontSize: '13px', fontWeight: 600, cursor: filledMessage.trim() ? 'pointer' : 'not-allowed', fontFamily: 'Inter', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              Share via WhatsApp
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};
// ──────────────────────────────────────────────────────────────────────────────

// Card Preview Popup Component
const CardPreviewModal = ({ guest, onClose }) => {
  if (!guest) return null;

  return ReactDOM.createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(26,10,0,0.85)', backdropFilter: 'blur(8px)' }}
      />

      {/* Centered container */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', pointerEvents: 'none' }}>

        {/* Modal box */}
        <div
          onClick={e => e.stopPropagation()}
          style={{ width: 'min(460px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 32px)', background: 'var(--white)', borderRadius: 'var(--radius-xl)', boxShadow: '0 24px 60px rgba(0,0,0,0.5)', display: 'flex', flexDirection: 'column', overflow: 'hidden', pointerEvents: 'all' }}
        >
          {/* Header */}
          <div style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
            <div>
              <h3 style={{ fontFamily: 'Poppins', fontSize: '15px', fontWeight: 700, color: 'white', margin: 0 }}>{guest.guestName}</h3>
              <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '12px', margin: '2px 0 0' }}>
                {guest.ticketType} &bull; {guest.phone} &bull; <code style={{ color: 'var(--secondary)', fontWeight: 600 }}>{guest.verificationCode}</code>
              </p>
            </div>
            <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>

          {/* Card Image */}
          <div style={{ background: '#1a0a00', flex: 1, overflowY: 'auto' }}>
            {guest.cardUrl ? (
              <img
                src={guest.cardUrl}
                alt={guest.guestName}
                style={{ width: '100%', height: 'auto', display: 'block' }}
                onError={e => {
                  const url = guest.cardUrl;
                  if (url.includes('/upload/') && !url.includes('f_jpg')) {
                    e.target.src = url.replace('/upload/', '/upload/f_jpg,q_auto/');
                  } else {
                    e.target.style.display = 'none';
                  }
                }}
              />
            ) : guest.qrCodeUrl ? (
              <div style={{ padding: '32px', textAlign: 'center' }}>
                <div style={{ display: 'inline-block', background: 'white', padding: '16px', borderRadius: '16px' }}>
                  <img src={guest.qrCodeUrl} alt="QR" style={{ width: '180px', height: '180px', display: 'block' }} />
                  <p style={{ margin: '8px 0 0', fontSize: '13px', fontWeight: 800, color: '#1A0A00', letterSpacing: '2px', textAlign: 'center' }}>{guest.ticketType?.toUpperCase()}</p>
                </div>
                <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '12px' }}>Card is being generated...</p>
              </div>
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '13px' }}>QR code is being generated...</div>
            )}
          </div>

          {/* Footer */}
          {guest.cardUrl && (
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-light)', display: 'flex', gap: '10px', justifyContent: 'center', flexShrink: 0, background: 'var(--white)' }}>
              <button
                onClick={async () => {
                  try {
                    const r = await fetch(guest.cardUrl);
                    const blob = await r.blob();
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url; a.download = `${guest.guestName.replace(/\s+/g,'_')}_card.jpg`;
                    document.body.appendChild(a); a.click(); document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  } catch { window.open(guest.cardUrl, '_blank'); }
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '9px 22px', background: 'var(--primary)', color: 'white', borderRadius: 'var(--radius)', fontSize: '13px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
                Download JPG
              </button>
              <button onClick={onClose} style={{ padding: '9px 16px', background: 'var(--cream-dark)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '13px', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                Close
              </button>
            </div>
          )}

        </div>
      </div>
    </>,
    document.body
  );
};

const GuestList = () => {
  const { id: eventId } = useParams();
  const qc = useQueryClient();
  const fileRef = useRef();

  const [search, setSearch] = useState('');
  const [rsvpFilter, setRsvpFilter] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [page, setPage] = useState(1);
  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selected, setSelected] = useState(new Set());
  const [previewGuest, setPreviewGuest] = useState(null);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [editGuest, setEditGuest] = useState(null);
  const [scanHistoryGuest, setScanHistoryGuest] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [waShareGuest, setWaShareGuest] = useState(null);
  const [skipModal, setSkipModal] = useState(false);
  const [skipList, setSkipList] = useState([]);

  const { data: eventData } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => eventsAPI.getOne(eventId).then(r => r.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['guests', eventId, search, rsvpFilter, showDeleted, page],
    queryFn: () => guestsAPI.getAll(eventId, {
      search, rsvpStatus: rsvpFilter, isDeleted: showDeleted, page, limit: 50,
    }).then(r => r.data),
    keepPreviousData: true,
    // Auto-refresh every 5s if any guest is still generating QR/card
    refetchInterval: (data) => {
      const guests = data?.guests || [];
      const stillGenerating = guests.some(g => !g.qrCodeUrl || !g.qrToken);
      return stillGenerating ? 5000 : false;
    },
  });

  const addMutation = useMutation({
    mutationFn: (d) => guestsAPI.add(eventId, d),
    onSuccess: () => { qc.invalidateQueries(['guests', eventId]); toast.success('Guest added.'); setAddModal(false); setForm(emptyForm); },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: guestsAPI.delete,
    onSuccess: () => { qc.invalidateQueries(['guests', eventId]); toast.success('Guest deleted.'); },
    onError: (err) => toast.error(err.message),
  });

  const restoreMutation = useMutation({
    mutationFn: guestsAPI.restore,
    onSuccess: () => { qc.invalidateQueries(['guests', eventId]); toast.success('Guest restored.'); },
    onError: (err) => toast.error(err.message),
  });

  const genQRMutation = useMutation({
    mutationFn: guestsAPI.generateAllQR,
    onSuccess: (r) => {
      qc.invalidateQueries(['guests', eventId]);
      qc.invalidateQueries(['qr-progress', eventId]);
      const total = r.data.total || 0;
      if (total === 0) {
        toast.success('All guests already have QR codes.', { duration: 5000 });
      } else {
        toast.success(`Generating ${total} QR codes in background.`);
      }
    },
    onError: (err) => toast.error(err.message),
  });

  const importMutation = useMutation({
    mutationFn: ({ fd }) => guestsAPI.import(eventId, fd),
    onSuccess: (r) => {
      qc.invalidateQueries(['guests', eventId]);
      const imported = r.data.imported ?? 0;
      const skipped  = r.data.skipped  ?? 0;
      const errors   = r.data.errors   || [];

      if (skipped > 0 && errors.length > 0) {
        setSkipList(errors);
        setSkipModal(true);
        toast.success(`${imported} imported. ${skipped} waliskipwa — angalia orodha.`, { duration: 5000 });
      } else {
        toast.success(`${imported} guests imported.${skipped > 0 ? ` ${skipped} skipped.` : ''}`);
      }
    },
    onError: (err) => {
      const msg = err.response?.data?.hint || err.response?.data?.message || err.message;
      toast.error(msg, { duration: 6000 });
    },
  });

  const deleteAllMutation = useMutation({
    mutationFn: () => guestsAPI.deleteAll(eventId),
    onSuccess: () => { qc.invalidateQueries(['guests', eventId]); toast.success('All guests deleted.'); },
    onError: (err) => toast.error(err.message),
  });

  const resetScanMutation = useMutation({
    mutationFn: guestsAPI.resetScan,
    onSuccess: () => { qc.invalidateQueries(['guests', eventId]); toast.success('Scan reset. Guest can enter again.'); },
    onError: (err) => toast.error(err.message),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, data }) => guestsAPI.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries(['guests', eventId]);
      toast.success('Guest updated successfully.');
      setEditModal(false);
      setEditGuest(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || err.message),
  });

  // Card generation progress polling
  const { data: cardProgressData } = useQuery({
    queryKey: ['card-progress', eventId],
    queryFn: () => cardsAPI.getProgress(eventId).then(r => r.data),
    refetchInterval: (data) => data?.status === 'running' ? 2000 : false,
  });
  const cardProgress = cardProgressData?.status === 'running' ? cardProgressData : null;

  // QR generation progress polling
  const { data: qrProgressData } = useQuery({
    queryKey: ['qr-progress', eventId],
    queryFn: () => guestsAPI.getQRProgress(eventId).then(r => r.data),
    refetchInterval: (data) => data?.status === 'running' ? 2000 : false,
  });
  const qrProgress = qrProgressData?.status === 'running' ? qrProgressData : null;

  // Live RSVP stats — poll every 10s
  const { data: rsvpStatsData } = useQuery({
    queryKey: ['rsvp-stats-live', eventId],
    queryFn: () => rsvpAPI.getStats(eventId).then(r => r.data),
    refetchInterval: 10000,
  });
  const rsvpConfirmed = rsvpStatsData?.stats?.confirmedHeadcount || rsvpStatsData?.stats?.confirmed || 0;
  const rsvpTotal     = rsvpStatsData?.stats?.totalHeadcount     || rsvpStatsData?.stats?.total     || 0;

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('csv', file);
    importMutation.mutate({ fd });
    e.target.value = '';
  };

  const openEditModal = (g) => {
    setEditGuest(g);
    setEditForm({ guestName: g.guestName, phone: g.phone, email: g.email || '', ticketType: g.ticketType, tableNumber: g.tableNumber || '', notes: g.notes || '' });
    setFormErrors({});
    setEditModal(true);
  };

  const handleAddGuest = () => {
    const errors = {};
    if (!form.guestName.trim()) errors.guestName = 'Name is required';
    if (!form.phone.trim()) errors.phone = 'Phone number is required';
    else if (!validatePhone(form.phone)) errors.phone = 'Invalid phone number (e.g. 0754696878 or 255754696878)';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({});
    addMutation.mutate(form);
  };

  const handleEditGuest = () => {
    const errors = {};
    if (!editForm.guestName.trim()) errors.guestName = 'Name is required';
    if (editForm.phone && !validatePhone(editForm.phone)) errors.phone = 'Invalid phone number (e.g. 0754696878 or 255754696878)';
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }
    setFormErrors({});
    editMutation.mutate({ id: editGuest._id, data: editForm });
  };

  const handleDownloadCSV = async () => {
    try {
      const res = await guestsAPI.downloadCSV(eventId);
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url; a.download = `guests-${eventId}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch { toast.error('Download failed.'); }
  };

  const guests = data?.guests || [];
  const pagination = data?.pagination || {};
  const totalHeadcount = data?.totalHeadcount;
  const event = eventData?.event;
  const toggleSelect = (id) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  return (
    <div className="page-container fade-in">
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
        <Link to="/events" style={{ color: 'var(--primary)' }}>Events</Link>
        <span>/</span>
        <Link to={`/events/${eventId}`} style={{ color: 'var(--primary)' }}>{event?.name || 'Event'}</Link>
        <span>/</span>
        <span>Guests</span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'Poppins', fontSize: '22px', fontWeight: 700, color: 'var(--primary-dark)', margin: 0 }}>
            Guest Management
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 0' }}>
            {pagination.total || 0} guests {showDeleted ? '(deleted)' : ''}
            {totalHeadcount && totalHeadcount !== pagination.total ? (
              <span style={{ marginLeft: '8px', color: 'var(--primary)', fontWeight: 600, background: 'var(--cream-dark)', padding: '2px 8px', borderRadius: '10px', fontSize: '12px' }}>
                {totalHeadcount} people total
              </span>
            ) : null}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={handleDownloadCSV}>Export CSV</Button>
          <a href="/guests-template.csv" download="guests-template.csv" style={{
            padding: '6px 14px', borderRadius: 'var(--radius)',
            background: 'var(--cream-dark)', color: 'var(--primary)',
            border: '1px solid var(--border)', fontSize: '13px',
            fontWeight: 500, textDecoration: 'none', fontFamily: 'Inter',
            display: 'inline-flex', alignItems: 'center', gap: '6px',
          }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            CSV Template
          </a>
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()} loading={importMutation.isPending}>
            Import CSV
          </Button>
          <input ref={fileRef} type="file" accept=".csv" onChange={handleImport} style={{ display: 'none' }} />
          <Button variant="secondary" size="sm" onClick={() => genQRMutation.mutate(eventId)} loading={genQRMutation.isPending}>
            Generate QR Codes
          </Button>
          <Button variant="primary" size="sm" onClick={() => { setForm(emptyForm); setAddModal(true); }}>
            + Add Guest
          </Button>
        </div>
      </div>

      {/* Card Generation Progress Bar */}
      {cardProgress && (
        <div style={{ background: 'var(--white)', borderRadius: 'var(--radius)', border: '1px solid var(--secondary)', padding: '14px 18px', marginBottom: '16px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#C9A84C', animation: 'pulse 1.5s ease-in-out infinite' }} />
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary-dark)', fontFamily: 'Poppins' }}>
                Generating cards...
              </span>
            </div>
            <span style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: 700 }}>
              {cardProgress.done}/{cardProgress.total} ({cardProgress.pct}%)
            </span>
          </div>
          <div style={{ background: 'var(--cream-dark)', borderRadius: '6px', height: '10px', overflow: 'hidden' }}>
            <div style={{ width: `${cardProgress.pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), var(--secondary))', borderRadius: '6px', transition: 'width .5s ease' }} />
          </div>
          {cardProgress.failed > 0 && (
            <p style={{ fontSize: '11px', color: 'var(--danger)', margin: '6px 0 0' }}>{cardProgress.failed} cards failed</p>
          )}
        </div>
      )}

      {/* QR Code Generation Progress Bar */}
      {qrProgress && (
        <div style={{ background: 'var(--white)', borderRadius: 'var(--radius)', border: '1px solid #818CF8', padding: '14px 18px', marginBottom: '16px', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#4F46E5', animation: 'pulse 1.5s ease-in-out infinite' }} />
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--primary-dark)', fontFamily: 'Poppins' }}>
                Generating QR codes...
              </span>
            </div>
            <span style={{ fontSize: '13px', color: '#4F46E5', fontWeight: 700 }}>
              {qrProgress.done}/{qrProgress.total} ({qrProgress.pct}%)
            </span>
          </div>
          <div style={{ background: 'var(--cream-dark)', borderRadius: '6px', height: '10px', overflow: 'hidden' }}>
            <div style={{ width: `${qrProgress.pct}%`, height: '100%', background: 'linear-gradient(90deg, #4F46E5, #818CF8)', borderRadius: '6px', transition: 'width .5s ease' }} />
          </div>
          {qrProgress.failed > 0 && (
            <p style={{ fontSize: '11px', color: 'var(--danger)', margin: '6px 0 0' }}>{qrProgress.failed} QR codes failed</p>
          )}
          <style>{`@keyframes pulse{0%,100%{opacity:.6;transform:scale(1)}50%{opacity:1;transform:scale(1.3)}}`}</style>
        </div>
      )}

      {/* Reminder after QR done — go to CardGenerator */}
      {qrProgressData?.status === 'done' && !cardProgress && (
        <div style={{ background: '#EEF2FF', borderRadius: 'var(--radius)', border: '1px solid #C7D2FE', padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4F46E5" strokeWidth="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <span style={{ fontSize: '13px', color: '#3730A3', fontWeight: 500 }}>QR codes generated. Go to Card Generator to update cards.</span>
          </div>
          <a href={`/events/${eventId}/cards`} style={{ padding: '5px 14px', background: '#4F46E5', color: 'white', borderRadius: 'var(--radius-sm)', fontSize: '12px', fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap' }}>
            Generate Cards
          </a>
        </div>
      )}

      {/* Live RSVP counter */}
      {rsvpTotal > 0 && (
        <div style={{ background: 'var(--white)', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', padding: '10px 16px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, whiteSpace: 'nowrap' }}>Live RSVP</span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--success)', whiteSpace: 'nowrap' }}>{rsvpConfirmed} confirmed</span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>of {rsvpTotal}</span>
          <div style={{ flex: 1, height: '6px', background: 'var(--cream-dark)', borderRadius: '4px', overflow: 'hidden', minWidth: '60px' }}>
            <div style={{ width: `${Math.round((rsvpConfirmed / rsvpTotal) * 100)}%`, height: '100%', background: 'var(--success)', borderRadius: '4px', transition: 'width .8s ease' }} />
          </div>
          <span style={{ fontSize: '12px', color: 'var(--success)', fontWeight: 600, whiteSpace: 'nowrap' }}>{Math.round((rsvpConfirmed / rsvpTotal) * 100)}%</span>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text" placeholder="Search by name, phone, or code..."
          value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          style={{
            flex: '1 1 240px', padding: '9px 14px',
            border: '1px solid var(--border)', borderRadius: 'var(--radius)',
            fontSize: '14px', outline: 'none', fontFamily: 'Inter',
          }}
        />
        <select value={rsvpFilter} onChange={e => setRsvpFilter(e.target.value)}
          style={{ padding: '9px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius)', fontSize: '14px', outline: 'none', fontFamily: 'Inter' }}>
          <option value="">All RSVP</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="declined">Declined</option>
        </select>
        <button onClick={() => setShowDeleted(p => !p)} style={{
          padding: '9px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
          fontSize: '13px', cursor: 'pointer', fontFamily: 'Inter',
          background: showDeleted ? 'var(--danger-light)' : 'var(--white)',
          color: showDeleted ? 'var(--danger)' : 'var(--text-secondary)',
        }}>
          {showDeleted ? 'View Active' : 'View Deleted'}
        </button>
        {!showDeleted && guests.length > 0 && (
          <button onClick={() => { if (window.confirm('Delete all guests?')) deleteAllMutation.mutate(); }}
            style={{ padding: '9px 14px', border: 'none', borderRadius: 'var(--radius)', fontSize: '13px', cursor: 'pointer', fontFamily: 'Inter', background: 'var(--danger-light)', color: 'var(--danger)' }}>
            Delete All
          </button>
        )}
      </div>

      {/* Table */}
      <div style={{ background: 'var(--white)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-md)', border: '1px solid var(--border-light)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--cream)', borderBottom: '1px solid var(--border)' }}>
                {['Guest Name', 'Phone', 'Ticket', 'RSVP', 'Message', 'Scan', 'Code', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</td></tr>
              ) : guests.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  {showDeleted ? 'No deleted guests.' : 'No guests yet. Add your first guest.'}
                </td></tr>
              ) : guests.map((g, i) => (
                <tr key={g._id} style={{ borderBottom: '1px solid var(--border-light)', background: i % 2 === 0 ? 'var(--white)' : 'var(--cream)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 500, fontSize: '14px', color: 'var(--primary-dark)' }}>{g.guestName}</div>
                    {g.email && <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{g.email}</div>}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{g.phone}</td>
                  <td style={{ padding: '12px 16px' }}><Badge status={g.ticketType} /></td>
                  <td style={{ padding: '12px 16px' }}><Badge status={g.rsvpStatus} /></td>
                  <td style={{ padding: '12px 16px' }}><Badge status={g.messageStatus} /></td>
                  <td style={{ padding: '12px 16px' }}><Badge status={g.scanStatus} /></td>
                  <td style={{ padding: '12px 16px' }}>
                    <code style={{ fontSize: '11px', background: 'var(--cream)', padding: '2px 6px', borderRadius: '4px', color: 'var(--primary)' }}>
                      {g.verificationCode}
                    </code>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
                      {/* View Card Button — opens popup */}
                      <button
                        onClick={() => setPreviewGuest(g)}
                        style={{ padding: '4px 10px', background: 'var(--primary)', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="View Card"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        Card
                      </button>

                      {/* Edit button */}
                      <button
                        onClick={() => openEditModal(g)}
                        style={{ padding: '4px 10px', background: '#EEF2FF', border: '1px solid #C7D2FE', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#4338CA', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        title="Edit Guest"
                      >
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        Edit
                      </button>

                      {/* WhatsApp direct share — no API, opens wa.me */}
                      {g.phone && (
                        <button
                          onClick={() => setWaShareGuest(g)}
                          style={{ padding: '4px 10px', background: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#15803D', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Send WhatsApp (no API)"
                        >
                          <svg viewBox="0 0 24 24" width="11" height="11" fill="#15803D"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                          WA
                        </button>
                      )}

                      {/* Scan history button */}
                      {(g.scanHistory?.length > 0 || g.scanStatus === 'scanned') && (
                        <button
                          onClick={() => setScanHistoryGuest(g)}
                          style={{ padding: '4px 10px', background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#166534', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                          title="Scan History"
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                          History
                        </button>                      )}

                      {/* Preview as Guest — opens invitation website */}
                      {event?.slug && g.verificationCode && (
                        <a
                          href={`/event/${event.slug}?code=${g.verificationCode}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ padding: '4px 10px', background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#92400E', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none', fontFamily: 'Inter' }}
                          title="Preview invitation as this guest"
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                          Invite
                        </a>
                      )}

                      {/* QR generating indicator */}
                      {!g.qrCodeUrl && (
                        <span style={{ padding: '4px 8px', background: '#FEF9C3', border: '1px solid #FDE047', borderRadius: 'var(--radius-sm)', fontSize: '10px', color: '#854D0E' }}>
                          ⟳ QR...
                        </span>
                      )}

                      {/* Reset Scan — only if scanned */}
                      {g.scanStatus === 'scanned' || g.scanStatus === 'duplicate_scan' ? (
                        <button
                          onClick={() => { if (window.confirm(`Reset scan for ${g.guestName}? They will be able to enter again.`)) resetScanMutation.mutate(g._id); }}
                          style={{ padding: '4px 10px', background: '#DBEAFE', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: '#1E40AF', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
                          title="Reset Scan"
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.95"/></svg>
                          Reset
                        </button>
                      ) : null}

                      {/* Restore / Delete */}
                      {showDeleted ? (
                        <button onClick={() => restoreMutation.mutate(g._id)} style={{ padding: '4px 10px', background: 'var(--success-light)', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'var(--success)', cursor: 'pointer' }}>
                          Restore
                        </button>
                      ) : (
                        <button onClick={() => deleteMutation.mutate(g._id)} style={{ padding: '4px 8px', background: 'var(--danger-light)', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: '11px', color: 'var(--danger)', cursor: 'pointer' }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                        </button>
                      )}
                    </div>
                    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '16px', borderTop: '1px solid var(--border-light)' }}>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}
              style={{ padding: '6px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--white)', cursor: page > 1 ? 'pointer' : 'not-allowed', opacity: page <= 1 ? 0.5 : 1 }}>
              Prev
            </button>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Page {page} of {pagination.pages}
            </span>
            <button onClick={() => setPage(p => Math.min(pagination.pages, p + 1))} disabled={page >= pagination.pages}
              style={{ padding: '6px 14px', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', background: 'var(--white)', cursor: page < pagination.pages ? 'pointer' : 'not-allowed', opacity: page >= pagination.pages ? 0.5 : 1 }}>
              Next
            </button>
          </div>
        )}
      </div>

      {/* Add Guest Modal */}
      <Modal isOpen={addModal} onClose={() => { setAddModal(false); setFormErrors({}); }} title="Add Guest" width="480px" offsetTop={48}
        footer={
          <>
            <Button variant="secondary" onClick={() => { setAddModal(false); setFormErrors({}); }}>Cancel</Button>
            <Button variant="primary" loading={addMutation.isPending} onClick={handleAddGuest}>Add Guest</Button>
          </>
        }
      >
        <div>
          <Input label="Guest Name *" name="guestName" value={form.guestName} onChange={e => { setForm(p => ({ ...p, guestName: e.target.value })); setFormErrors(p => ({ ...p, guestName: '' })); }} required />
          {formErrors.guestName && <p style={{ color: 'var(--danger)', fontSize: '11px', margin: '-8px 0 8px', fontFamily: 'Inter' }}>{formErrors.guestName}</p>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          <div>
            <Input label="Phone Number *" name="phone" value={form.phone} onChange={e => { setForm(p => ({ ...p, phone: e.target.value })); setFormErrors(p => ({ ...p, phone: '' })); }} required placeholder="0754696878" />
            {formErrors.phone && <p style={{ color: 'var(--danger)', fontSize: '11px', margin: '-8px 0 8px', fontFamily: 'Inter' }}>{formErrors.phone}</p>}
          </div>
          <Select label="Ticket Type" name="ticketType" value={form.ticketType}
            onChange={e => setForm(p => ({ ...p, ticketType: e.target.value }))}
            options={ticketOptions}
          />
        </div>
        <Input label="Email (optional)" name="email" type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          <Input label="Table Number" name="tableNumber" value={form.tableNumber} onChange={e => setForm(p => ({ ...p, tableNumber: e.target.value }))} />
          <Input label="Notes" name="notes" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
        </div>
      </Modal>

      {/* Edit Guest Modal */}
      <Modal isOpen={editModal} onClose={() => { setEditModal(false); setFormErrors({}); }} title={`Edit: ${editGuest?.guestName || ''}`} width="480px" offsetTop={48}
        footer={
          <>
            <Button variant="secondary" onClick={() => { setEditModal(false); setFormErrors({}); }}>Cancel</Button>
            <Button variant="primary" loading={editMutation.isPending} onClick={handleEditGuest}>Save Changes</Button>
          </>
        }
      >
        <div>
          <Input label="Guest Name *" name="guestName" value={editForm.guestName} onChange={e => { setEditForm(p => ({ ...p, guestName: e.target.value })); setFormErrors(p => ({ ...p, guestName: '' })); }} required />
          {formErrors.guestName && <p style={{ color: 'var(--danger)', fontSize: '11px', margin: '-8px 0 8px', fontFamily: 'Inter' }}>{formErrors.guestName}</p>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          <div>
            <Input label="Phone Number" name="phone" value={editForm.phone} onChange={e => { setEditForm(p => ({ ...p, phone: e.target.value })); setFormErrors(p => ({ ...p, phone: '' })); }} placeholder="0754696878" />
            {formErrors.phone && <p style={{ color: 'var(--danger)', fontSize: '11px', margin: '-8px 0 8px', fontFamily: 'Inter' }}>{formErrors.phone}</p>}
          </div>
          <Select label="Ticket Type" name="ticketType" value={editForm.ticketType}
            onChange={e => setEditForm(p => ({ ...p, ticketType: e.target.value }))}
            options={ticketOptions}
          />
        </div>
        <Input label="Email (optional)" name="email" type="email" value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 12px' }}>
          <Input label="Table Number" name="tableNumber" value={editForm.tableNumber} onChange={e => setEditForm(p => ({ ...p, tableNumber: e.target.value }))} />
          <Input label="Notes" name="notes" value={editForm.notes} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
        </div>
      </Modal>

      {/* Scan History Modal */}
      {scanHistoryGuest && ReactDOM.createPortal(
        <>
          <div onClick={() => setScanHistoryGuest(null)} style={{ position: 'fixed', inset: 0, zIndex: 9998, background: 'rgba(26,10,0,0.7)', backdropFilter: 'blur(4px)' }} />
          <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', pointerEvents: 'none' }}>
            <div onClick={e => e.stopPropagation()} style={{ width: 'min(480px, calc(100vw - 32px))', maxHeight: 'calc(100vh - 32px)', background: 'var(--white)', borderRadius: 'var(--radius-xl)', boxShadow: '0 24px 60px rgba(0,0,0,0.4)', overflow: 'hidden', pointerEvents: 'all', display: 'flex', flexDirection: 'column' }}>
              <div style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ fontFamily: 'Poppins', fontSize: '15px', fontWeight: 700, color: 'white', margin: 0 }}>Scan History</h3>
                  <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px', margin: '2px 0 0' }}>{scanHistoryGuest.guestName} · {scanHistoryGuest.ticketType}</p>
                </div>
                <button onClick={() => setScanHistoryGuest(null)} style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
              </div>
              <div style={{ padding: '16px', overflowY: 'auto' }}>
                {(!scanHistoryGuest.scanHistory || scanHistoryGuest.scanHistory.length === 0) ? (
                  <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '10px', opacity: 0.4 }}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <p style={{ fontSize: '13px', margin: 0 }}>No scan history</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {scanHistoryGuest.scanHistory.map((s, i) => (
                      <div key={i} style={{ padding: '12px 14px', background: 'var(--cream)', borderRadius: 'var(--radius)', border: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--primary-dark)', margin: '0 0 3px' }}>
                            Entry #{s.entryNumber || i + 1}
                          </p>
                          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                            {s.scannedAt ? new Date(s.scannedAt).toLocaleString('sw-TZ', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                          </p>
                          {s.scannerName && <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '2px 0 0' }}>Scanner: {s.scannerName}</p>}
                        </div>
                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--success)', flexShrink: 0 }} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>,
        document.body
      )}

      {/* Card Preview Popup */}
      <CardPreviewModal guest={previewGuest} onClose={() => setPreviewGuest(null)} />

      {/* WhatsApp Direct Share Modal */}
      <WhatsAppShareModal guest={waShareGuest} event={event} onClose={() => setWaShareGuest(null)} />

      {/* Import Skip Details Modal */}
      {skipModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--white)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', width: '100%', maxWidth: '520px', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ fontFamily: 'Poppins', fontSize: '15px', fontWeight: 700, color: 'var(--primary-dark)', margin: 0 }}>
                  Wageni Waliorukwa ({skipList.length})
                </h3>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '3px 0 0' }}>
                  Hawa hawakuingizwa — waweza kuwaongeza wewe mwenyewe moja kwa moja
                </p>
              </div>
              <button onClick={() => setSkipModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--text-muted)', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ overflow: 'auto', flex: 1, padding: '8px 0' }}>
              {skipList.map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '10px 20px', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: 'var(--danger-light, #FEF2F2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '1px' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)', margin: '0 0 2px', fontFamily: 'Poppins' }}>
                      {s.guestName || `Row ${s.row}`}
                    </p>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                      Sababu: {s.reason}
                    </p>
                  </div>
                  {s.guestName && (
                    <button
                      onClick={() => {
                        setForm(prev => ({ ...emptyForm, guestName: s.guestName }));
                        setAddModal(true);
                      }}
                      style={{ padding: '4px 10px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 'var(--radius-sm)', fontSize: '11px', fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
                    >
                      + Ongeza
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border-light)', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setSkipModal(false)} style={{ padding: '8px 20px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 'var(--radius)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                Sawa, Nimeelewa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestList;
