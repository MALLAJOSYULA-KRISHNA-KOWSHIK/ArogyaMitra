import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { useTranslation } from 'react-i18next';
import { PhoneCall, Plus, X, Trash2, Loader2, AlertCircle, CheckCircle2, User, AlertTriangle } from 'lucide-react';

const Emergency = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { t } = useTranslation();
  const [formData, setFormData] = useState({ name: '', relationship_type: '', phone_number: '' });

  const fetchContacts = async () => {
    try { const res = await api.get('/emergency-contacts/'); setContacts(res.data); } catch { setError('Failed to load contacts'); }
  };
  useEffect(() => { fetchContacts().finally(() => setLoading(false)); }, []);

  const handleCreate = async (e) => {
    e.preventDefault(); setSubmitting(true); setError(''); setSuccess('');
    try {
      await api.post('/emergency-contacts/', formData);
      setSuccess('Contact added!'); setShowForm(false);
      setFormData({ name: '', relationship_type: '', phone_number: '' });
      await fetchContacts();
    } catch (err) { setError(err.response?.data?.detail || 'Failed to add contact'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this contact?')) return;
    try { await api.delete(`/emergency-contacts/${id}`); await fetchContacts(); } catch { setError('Failed to delete'); }
  };

  if (loading) return <div className="flex items-center justify-center h-full p-12"><Loader2 className="h-12 w-12 text-destructive animate-spin" /></div>;

  return (
    <div className="min-h-[calc(100vh-80px)] bg-red-50/30 p-6 md:p-10 font-sans">
      <div className="max-w-4xl mx-auto">
        
        {/* Emergency Hero Banner */}
        <div className="bg-destructive text-destructive-foreground p-8 md:p-12 rounded-[2rem] mb-10 shadow-lg shadow-destructive/20 relative overflow-hidden flex flex-col items-center text-center">
          <div className="absolute -top-10 -right-10 opacity-10">
            <AlertTriangle className="h-64 w-64" />
          </div>
          
          <div className="bg-white/20 p-4 rounded-full mb-6 relative z-10 backdrop-blur-md">
            <PhoneCall className="h-10 w-10 text-white animate-pulse" />
          </div>
          
          <h1 className="text-4xl md:text-5xl font-black mb-4 relative z-10">{t('emergency.title')}</h1>
          <p className="text-destructive-foreground/90 font-medium text-lg md:text-xl max-w-lg mb-8 relative z-10">
            If you or someone else is experiencing a severe medical emergency, seek immediate help.
          </p>
          
          <a href="tel:112" className="bg-white text-destructive font-black px-10 py-5 rounded-full hover:bg-red-50 hover:scale-105 transition-all shadow-xl flex items-center gap-3 text-2xl relative z-10 w-full sm:w-auto justify-center">
            <PhoneCall className="h-8 w-8" /> {t('emergency.call_ambulance')} (112)
          </a>
        </div>

        {/* Contacts Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
          <h2 className="text-2xl font-extrabold text-foreground tracking-tight">{t('emergency.contacts')}</h2>
          <button 
            onClick={() => setShowForm(!showForm)} 
            className={`px-6 py-2.5 rounded-full font-bold transition-all flex items-center gap-2 shadow-sm ${
              showForm 
                ? 'bg-muted text-muted-foreground hover:bg-muted-foreground/10' 
                : 'bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive hover:text-white'
            }`}
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />} 
            {showForm ? t('appointments.cancel') : 'Add Contact'}
          </button>
        </div>

        {error && <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-2 text-destructive text-sm font-bold shadow-sm"><AlertCircle className="h-5 w-5" /> {error}</div>}
        {success && <div className="mb-6 p-4 bg-accent/10 border border-accent/20 rounded-2xl flex items-center gap-2 text-accent text-sm font-bold shadow-sm"><CheckCircle2 className="h-5 w-5" /> {success}</div>}

        {/* Add Contact Form */}
        {showForm && (
          <form onSubmit={handleCreate} className="bg-card p-8 rounded-3xl border-2 border-destructive/20 mb-8 space-y-5 shadow-soft animate-in slide-in-from-top-4 fade-in duration-300">
            <h3 className="font-extrabold text-foreground text-xl mb-4">New Emergency Contact</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-bold text-card-foreground mb-1.5">{t('profile.full_name')} *</label>
                <input type="text" className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-destructive outline-none transition" placeholder="Contact name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
              </div>
              <div>
                <label className="block text-sm font-bold text-card-foreground mb-1.5">Relationship *</label>
                <input type="text" className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-destructive outline-none transition" placeholder="e.g. Family member, Doctor" value={formData.relationship_type} onChange={(e) => setFormData({...formData, relationship_type: e.target.value})} required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-1.5">{t('auth.phone')} *</label>
              <input type="tel" className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-destructive outline-none transition" placeholder="9876543210" value={formData.phone_number} onChange={(e) => setFormData({...formData, phone_number: e.target.value})} required />
            </div>
            <button type="submit" disabled={submitting} className="w-full bg-destructive text-white font-bold py-4 px-6 rounded-2xl hover:bg-destructive/90 transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 mt-2">
              {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />} {submitting ? t('common.loading') : 'Save Contact'}
            </button>
          </form>
        )}

        {/* Contacts List */}
        {contacts.length === 0 ? (
          <div className="bg-card p-12 rounded-3xl border border-border text-center shadow-sm">
            <div className="bg-destructive/5 inline-block p-5 rounded-full mb-4 border border-destructive/10">
              <User className="h-12 w-12 text-destructive/40" />
            </div>
            <p className="text-muted-foreground font-semibold">No emergency contacts added yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {contacts.map((c) => (
              <div key={c.id} className="bg-card p-6 rounded-3xl border border-border flex flex-col justify-between shadow-sm hover:shadow-soft hover:border-destructive/30 transition-all duration-300 group transform hover:-translate-y-1">
                <div className="flex items-start gap-4 mb-4">
                  <div className="bg-destructive/10 p-4 rounded-2xl shrink-0 group-hover:bg-destructive group-hover:text-white transition-colors">
                    <User className="h-6 w-6 text-destructive group-hover:text-white" />
                  </div>
                  <div>
                    <p className="font-extrabold text-foreground text-lg leading-tight mb-1">{c.name}</p>
                    <p className="text-sm font-bold text-muted-foreground">{c.relationship_type}</p>
                    <p className="text-sm font-bold text-foreground mt-1 font-mono">{c.phone_number}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 pt-4 border-t border-border mt-auto">
                  <a href={`tel:${c.phone_number}`} className="flex-1 bg-destructive/10 text-destructive font-bold py-2.5 rounded-xl hover:bg-destructive hover:text-white transition-all text-center flex items-center justify-center gap-2 text-sm">
                    <PhoneCall className="h-4 w-4" /> Call
                  </a>
                  <button onClick={() => handleDelete(c.id)} className="p-2.5 rounded-xl bg-muted text-muted-foreground hover:bg-destructive hover:text-white transition-all" title="Remove Contact">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default Emergency;
