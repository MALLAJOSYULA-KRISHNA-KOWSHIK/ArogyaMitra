import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useTranslation } from 'react-i18next';
import { FileText, Upload, Trash2, Plus, X, Loader2, AlertCircle, CheckCircle2, File, Activity, Image as ImageIcon, WifiOff } from 'lucide-react';
import { saveToOfflineStore, loadFromOfflineStore, STORES } from '../utils/offlineStorage';

const HealthRecords = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { t } = useTranslation();
  const [formData, setFormData] = useState({ title: '', record_type: 'Prescription', record_date: '', notes: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Track online/offline status — auto-resync when coming back online
  useEffect(() => {
    const goOnline = () => {
      setIsOffline(false);
      // Auto-resync: fetch fresh records when internet returns
      fetchRecords();
    };
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const fetchRecords = async () => {
    if (!navigator.onLine) {
      // Offline: load from IndexedDB
      try {
        const cached = await loadFromOfflineStore(STORES.HEALTH_RECORDS);
        if (cached && cached.length > 0) {
          setRecords(cached);
          setError('');
        } else {
          setError('No offline records available.');
        }
      } catch {
        setError('Failed to load offline records');
      }
      return;
    }
    // Online: fetch from API and auto-sync to IndexedDB
    try {
      const res = await api.get('/health-records/');
      setRecords(res.data);
      setError(''); // Clear any previous errors
      await saveToOfflineStore(STORES.HEALTH_RECORDS, res.data);
    } catch {
      // Network failed even though we thought we were online — try offline cache
      try {
        const cached = await loadFromOfflineStore(STORES.HEALTH_RECORDS);
        if (cached && cached.length > 0) {
          setRecords(cached);
          setError(''); // Clear errors if cache succeeds
        }
        else setError('Failed to load records');
      } catch {
        setError('Failed to load records');
      }
    }
  };

  useEffect(() => { fetchRecords().finally(() => setLoading(false)); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) { setError('Please select a file'); return; }
    setSubmitting(true); setError(''); setSuccess('');
    const data = new FormData();
    data.append('title', formData.title);
    data.append('record_type', formData.record_type);
    data.append('record_date', formData.record_date);
    data.append('notes', formData.notes);
    data.append('file', selectedFile);
    try {
      await api.post('/health-records/', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSuccess('Record uploaded successfully!'); 
      setShowForm(false);
      setFormData({ title: '', record_type: 'Prescription', record_date: '', notes: '' });
      setSelectedFile(null); 
      await fetchRecords();
    } catch (err) { setError(err.response?.data?.detail || 'Upload failed'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this record?')) return;
    try { await api.delete(`/health-records/${id}`); await fetchRecords(); } catch { setError('Failed to delete'); }
  };

  const getRecordIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'prescription': return <FileText className="h-5 w-5 text-primary" />;
      case 'lab report': return <Activity className="h-5 w-5 text-accent" />;
      case 'scan': return <ImageIcon className="h-5 w-5 text-secondary" />;
      default: return <File className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getRecordColor = (type) => {
    switch (type?.toLowerCase()) {
      case 'prescription': return 'bg-primary/10 border-primary/20 text-primary';
      case 'lab report': return 'bg-accent/10 border-accent/20 text-accent';
      case 'scan': return 'bg-secondary/20 border-secondary/30 text-secondary-foreground';
      default: return 'bg-muted border-border text-muted-foreground';
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full p-12"><Loader2 className="h-10 w-10 text-primary animate-spin" /></div>;

  return (
    <div className="p-6 md:p-10 pt-8 max-w-4xl mx-auto bg-background min-h-full font-sans pb-32">
      <div className="mb-10">
        <h1 className="text-3xl font-extrabold text-foreground tracking-tight leading-tight">{t('health_records.title')}</h1>
        <p className="text-muted-foreground font-medium mt-2">Manage your medical history in one place.</p>
      </div>

      {error && <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-2 text-destructive text-sm font-bold shadow-sm"><AlertCircle className="h-5 w-5" /> {error}</div>}
      {success && <div className="mb-6 p-4 bg-accent/10 border border-accent/20 rounded-2xl flex items-center gap-2 text-accent text-sm font-bold shadow-sm"><CheckCircle2 className="h-5 w-5" /> {success}</div>}

      {isOffline && (
        <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-3 text-amber-700 dark:text-amber-400 text-sm font-bold shadow-sm animate-in fade-in duration-300">
          <WifiOff className="h-5 w-5 shrink-0" />
          <div>
            <span className="block font-extrabold">Offline Mode</span>
            <span className="font-medium text-xs opacity-80">Viewing saved records. Uploads and deletions are disabled until you reconnect.</span>
          </div>
        </div>
      )}

      {/* Upload Modal (Instead of inline form, though we keep it in-place for simplicity, just styled nicely) */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 backdrop-blur-sm px-4">
          <form onSubmit={handleUpload} className="bg-card w-full max-w-lg p-8 rounded-3xl border border-border shadow-2xl animate-in zoom-in-95 fade-in duration-300">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-extrabold text-xl text-foreground">Upload Record</h3>
              <button type="button" onClick={() => setShowForm(false)} className="p-2 bg-muted hover:bg-muted-foreground/10 rounded-full transition-colors">
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-card-foreground mb-1.5">Title *</label>
                  <input type="text" className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-card-foreground mb-1.5">Type *</label>
                  <select className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition" value={formData.record_type} onChange={(e) => setFormData({...formData, record_type: e.target.value})}>
                    <option value="Prescription">{t('health_records.type_prescription')}</option>
                    <option value="Lab Report">{t('health_records.type_lab_report')}</option>
                    <option value="Scan">{t('health_records.type_scan')}</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-card-foreground mb-1.5">Date *</label>
                <input type="date" className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition" value={formData.record_date} onChange={(e) => setFormData({...formData, record_date: e.target.value})} max={new Date().toISOString().split('T')[0]} required />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-card-foreground mb-1.5">Notes (Optional)</label>
                <textarea className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition resize-none" rows="2" value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} />
              </div>
              
              <div>
                <label className="block text-sm font-bold text-card-foreground mb-1.5">File (PDF/JPG/PNG, max 10MB) *</label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer bg-muted hover:bg-muted-foreground/10 px-4 py-3 rounded-2xl border border-border transition-colors font-bold text-sm text-muted-foreground flex-1 text-center">
                    {selectedFile ? selectedFile.name : 'Choose File...'}
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => setSelectedFile(e.target.files[0])} required />
                  </label>
                </div>
              </div>
            </div>
            
            <button type="submit" disabled={submitting} className="w-full mt-8 bg-primary text-primary-foreground font-bold text-sm py-4 rounded-2xl hover:bg-brand-hover disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm transition-all hover:-translate-y-0.5">
              {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />} {submitting ? t('common.loading') : t('health_records.upload_btn')}
            </button>
          </form>
        </div>
      )}

      {/* Timeline View */}
      {records.length === 0 ? (
        <div className="bg-card p-12 rounded-3xl border border-border text-center shadow-sm">
          <div className="bg-muted inline-block p-5 rounded-full mb-4">
            <FileText className="h-12 w-12 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-sm font-semibold mb-4">{t('health_records.no_records')}</p>
          <button onClick={() => setShowForm(true)} disabled={isOffline} className={`font-bold hover:underline ${isOffline ? 'text-muted-foreground cursor-not-allowed' : 'text-primary'}`}>
            {isOffline ? 'Connect to internet to upload' : 'Upload your first record'}
          </button>
        </div>
      ) : (
        <div className="relative border-l-2 border-border ml-4 md:ml-6 pl-6 md:pl-10 space-y-10">
          {records.map((r) => {
            const fileUrl = `http://${window.location.hostname}:8000/${r.file_path?.replace(/\\/g, '/')}`;
            const isOffline = !navigator.onLine;
            
            return (
              <div key={r.id} className="relative group">
                {/* Timeline Dot */}
                <div className={`absolute -left-[35px] md:-left-[53px] h-12 w-12 rounded-full border-4 border-background flex items-center justify-center shadow-sm transition-transform group-hover:scale-110 ${getRecordColor(r.record_type)}`}>
                  {getRecordIcon(r.record_type)}
                </div>

                <div className="bg-card p-6 rounded-3xl border border-border shadow-sm hover:shadow-soft transition-all duration-300">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase tracking-wider ${getRecordColor(r.record_type)}`}>
                          {r.record_type}
                        </span>
                        <span className="text-xs font-bold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">{r.date}</span>
                      </div>
                      
                      <h3 className="text-lg font-extrabold text-foreground mb-2">{r.title}</h3>
                      {r.notes && <p className="text-sm font-medium text-muted-foreground mb-4 bg-muted/30 p-3 rounded-xl border border-muted">{r.notes}</p>}
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-start">
                      <button 
                        onClick={async (e) => {
                          e.preventDefault();
                          try {
                            const response = await fetch(fileUrl);
                            if (!response.ok) throw new Error("Network response was not ok");
                            const blob = await response.blob();
                            const blobUrl = URL.createObjectURL(blob);
                            window.open(blobUrl, '_blank');
                          } catch (err) {
                            alert("Unable to open file. You might be offline and this file hasn't been cached yet.");
                          }
                        }} 
                        className="bg-primary/10 text-primary hover:bg-primary/20 px-4 py-2 rounded-full text-sm font-bold transition-colors flex items-center gap-2"
                      >
                        <FileText className="h-4 w-4" /> View
                      </button>
                      <button 
                        onClick={() => handleDelete(r.id)} 
                        disabled={isOffline}
                        className={`p-2 rounded-full transition-colors ${isOffline ? 'bg-muted text-muted-foreground/50 cursor-not-allowed' : 'bg-destructive/10 text-destructive hover:bg-destructive/20'}`} 
                        title={isOffline ? "Cannot delete while offline" : "Delete"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Action Button for Upload */}
      <button 
        onClick={() => !isOffline && setShowForm(true)}
        disabled={isOffline}
        className={`fixed bottom-24 right-6 md:bottom-10 md:right-10 h-16 w-16 text-white rounded-full flex items-center justify-center z-40 transition-all duration-300 ${isOffline ? 'bg-muted cursor-not-allowed text-muted-foreground shadow-sm' : 'bg-primary shadow-soft hover:shadow-lg hover:scale-105 hover:bg-brand-hover group'}`}
        title={isOffline ? "Cannot upload while offline" : "Upload Record"}
      >
        {isOffline ? <WifiOff className="h-6 w-6" /> : <Plus className="h-8 w-8 group-hover:rotate-90 transition-transform duration-300" />}
      </button>

    </div>
  );
};

export default HealthRecords;
