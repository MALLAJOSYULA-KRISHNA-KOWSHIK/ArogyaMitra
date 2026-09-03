import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import api from '../api/axios';
import { useTranslation } from 'react-i18next';
import {
  Calendar, Clock, Plus, X, Loader2, AlertCircle, CheckCircle2, User, Building2, Stethoscope, ArrowLeft, Bell, RefreshCw, Hourglass, WifiOff
} from 'lucide-react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { useTTS } from '../context/TTSContext';
import { STORES, addToQueue, getQueue, removeFromQueue } from '../utils/offlineStorage';

const Appointments = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isEscalated = searchParams.get('escalated') === 'true';
  const urgency = searchParams.get('urgency');
  const openFormQuery = searchParams.get('openForm') === 'true';
  
  const voiceState = location.state || {};
  const voiceRef = useRef(voiceState);  // Persist voice state across re-renders
  const voiceProcessed = useRef(false); // Only auto-fill once

  const [appointments, setAppointments] = useState([]);
  const [appointmentReminders, setAppointmentReminders] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [doctors, setDoctors] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [facError, setFacError] = useState(false);
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState(false);
  const [successAppt, setSuccessAppt] = useState(null);
  const { t } = useTranslation();
  
  const [formData, setFormData] = useState({
    facility_id: '',
    specialization: '',
    doctor_id: '',
    preferred_date: '',
    preferred_time: '',
  });

  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [queuedAppointments, setQueuedAppointments] = useState([]);

  // Load offline data and sync
  const syncOfflineAppointments = async () => {
    try {
      const queue = await getQueue(STORES.APPOINTMENT_QUEUE);
      for (const item of queue) {
        try {
          await api.post('/appointments/', item.value);
          await removeFromQueue(STORES.APPOINTMENT_QUEUE, item.key);
        } catch (e) {
          console.error('Failed to sync appointment', e);
        }
      }
      // Reload queue and appointments
      fetchAppointments();
      const updatedQueue = await getQueue(STORES.APPOINTMENT_QUEUE);
      setQueuedAppointments(updatedQueue);
    } catch (err) {
      console.error('Queue sync error', err);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      syncOfflineAppointments();
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Load queue on mount
    getQueue(STORES.APPOINTMENT_QUEUE).then(setQueuedAppointments);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const fetchAppointments = async () => {
    try {
      if (navigator.onLine) {
        const res = await api.get('/appointments/');
        setAppointments(res.data);
      }
    } catch (err) {
      setError('Failed to load appointments');
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const [apptRes, facRes, reminderRes] = await Promise.allSettled([
          api.get('/appointments/'),
          api.get('/facilities/'),
          api.get('/appointment-reminders'),
        ]);
        if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data);
        if (reminderRes.status === 'fulfilled') setAppointmentReminders(reminderRes.value.data);
        if (facRes.status === 'fulfilled') {
          const loadedFacilities = facRes.value.data;
          setFacilities(loadedFacilities);

          // --- Voice auto-fill: run the entire chain sequentially ---
          const vs = voiceRef.current;
          if ((vs.openForm || openFormQuery) && !voiceProcessed.current && loadedFacilities.length > 0) {
            voiceProcessed.current = true;
            setShowForm(true);
            await autoFillFromVoice(loadedFacilities, vs);
          }
        }
      } catch (err) {
        setFacError(true);
        setError('Unable to load facilities.');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  // Sequential auto-fill: facility → specialization → doctor → date/time
  const autoFillFromVoice = async (facs, vs) => {
    try {
      let selectedFacilityId = null;
      let selectedSpec = null;
      let selectedDoctorId = null;

      // Helper to match voice intent (e.g. "Gynecology") with DB entries (e.g. "Gynecologist")
      const findMatchingSpecialty = (requested, availableList) => {
        if (!requested || requested === 'None') return null;
        if (availableList.includes(requested)) return requested;
        
        // Use the first 6 characters as a root (e.g., "Gyneco", "Cardio", "Pediat")
        const root = requested.toLowerCase().substring(0, 6);
        return availableList.find(a => a.toLowerCase().startsWith(root)) || null;
      };

      // Step 1: Find a facility that has the requested specialty
      if (vs.specialty) {
        for (const fac of facs) {
          try {
            const specRes = await api.get(`/facilities/${fac.id}/specializations`);
            const matched = findMatchingSpecialty(vs.specialty, specRes.data);
            if (matched) {
              selectedFacilityId = fac.id;
              selectedSpec = matched;
              setSpecializations(specRes.data);
              break;
            }
          } catch (e) { continue; }
        }
      }

      // Fallback: use first facility if no specialty match found
      if (!selectedFacilityId) {
        selectedFacilityId = facs[0].id;
        try {
          const specRes = await api.get(`/facilities/${selectedFacilityId}/specializations`);
          setSpecializations(specRes.data);
          
          if (vs.specialty && vs.specialty !== "None") {
            const matched = findMatchingSpecialty(vs.specialty, specRes.data);
            selectedSpec = matched || '';
          } else {
            // User didn't request a specialty, so just pick the first one
            selectedSpec = specRes.data[0] || '';
          }
        } catch (e) { /* ignore */ }
      }

      // Step 2: Fetch doctors for the selected facility + specialization
      if (selectedFacilityId && selectedSpec) {
        try {
          const docRes = await api.get(`/facilities/${selectedFacilityId}/doctors`, {
            params: { specialization: selectedSpec }
          });
          setDoctors(docRes.data);
          if (docRes.data.length > 0) {
            // Try to match doctor by name if user specified one
            if (vs.doctorName) {
              const matchedDoc = docRes.data.find(d => 
                d.name.toLowerCase().includes(vs.doctorName.toLowerCase())
              );
              selectedDoctorId = matchedDoc ? matchedDoc.id : docRes.data[0].id;
            } else {
              selectedDoctorId = docRes.data[0].id;
            }
          }
        } catch (e) { /* ignore */ }
      }

      // Step 3: Use extracted date or default to tomorrow
      let dateStr;
      if (vs.preferredDate) {
        dateStr = vs.preferredDate;
      } else {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateStr = tomorrow.toISOString().split('T')[0];
      }
      const timeStr = vs.preferredTime || '10:00';

      // Step 4: Update form with ALL values at once
      setFormData({
        facility_id: selectedFacilityId || '',
        specialization: selectedSpec || '',
        doctor_id: selectedDoctorId || '',
        preferred_date: dateStr,
        preferred_time: timeStr,
      });

      console.log('[Voice Auto-Fill]', { selectedFacilityId, selectedSpec, selectedDoctorId, dateStr, timeStr, doctorName: vs.doctorName });
    } catch (err) {
      console.error('Voice auto-fill failed:', err);
    }
  };

  // Normal (non-voice) cascading effects
  // Fetch specializations when facility changes manually
  useEffect(() => {
    // Skip if voice already handled the fill
    if (voiceProcessed.current) {
      return;
    }
    if (formData.facility_id) {
      api.get(`/facilities/${formData.facility_id}/specializations`)
        .then(res => {
          setSpecializations(res.data);
          setFormData(prev => ({ ...prev, specialization: '', doctor_id: '' }));
          setDoctors([]);
        })
        .catch(err => console.error(err));
    } else {
      setSpecializations([]);
    }
  }, [formData.facility_id]);

  const loadDoctors = (facilityId, specialization) => {
    setDocLoading(true);
    setDocError(false);
    api.get(`/facilities/${facilityId}/doctors`, {
      params: { specialization }
    })
    .then(res => {
      setDoctors(res.data);
      setFormData(prev => ({ ...prev, doctor_id: '' }));
    })
    .catch(err => {
      console.error(err);
      setDocError(true);
      setDoctors([]);
    })
    .finally(() => {
      setDocLoading(false);
    });
  };

  // Fetch doctors when specialization changes manually
  useEffect(() => {
    // Skip if voice already handled the fill
    if (voiceProcessed.current) {
      voiceProcessed.current = false; // Reset here so future manual changes work
      return;
    }
    if (formData.facility_id && formData.specialization) {
      loadDoctors(formData.facility_id, formData.specialization);
    } else {
      setDoctors([]);
    }
  }, [formData.specialization]);

  const isEscalatedFinal = isEscalated || location.state?.is_escalated || false;
  const urgencyFinal = urgency || location.state?.urgency || null;

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessAppt(null);
    try {
      const payload = {
        facility_id: formData.facility_id,
        doctor_id: formData.doctor_id,
        preferred_date: formData.preferred_date,
        preferred_time: formData.preferred_time,
        is_escalated: isEscalatedFinal,
        urgency_level: urgencyFinal
      };
      
      if (!navigator.onLine) {
        await addToQueue(STORES.APPOINTMENT_QUEUE, payload);
        const updatedQueue = await getQueue(STORES.APPOINTMENT_QUEUE);
        setQueuedAppointments(updatedQueue);
        setSuccessAppt({ ...payload, isOfflineQueued: true });
      } else {
        const res = await api.post('/appointments/', payload);
        setSuccessAppt(res.data);
      }
      
      setShowForm(false);
      setFormData({ facility_id: '', specialization: '', doctor_id: '', preferred_date: '', preferred_time: '' });
      await fetchAppointments();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create appointment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return;
    try {
      await api.put(`/appointments/${id}/cancel`);
      await fetchAppointments();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to cancel');
    }
  };

  const statusColors = {
    PENDING: 'bg-amber-100 text-amber-700 border border-amber-200',
    CONFIRMED: 'bg-accent/10 text-accent border border-accent/20',
    CANCELLED: 'bg-muted text-muted-foreground border border-border',
    COMPLETED: 'bg-secondary/20 text-secondary-foreground border border-secondary/30',
    REJECTED: 'bg-destructive/10 text-destructive border border-destructive/20',
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-muted-foreground font-semibold">Loading facilities...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto bg-background min-h-full font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <h1 className="text-3xl font-extrabold text-foreground tracking-tight">{t('appointments.title')}</h1>
        {!successAppt && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-primary text-primary-foreground px-6 py-2.5 rounded-full font-bold hover:bg-brand-hover hover:-translate-y-0.5 shadow-sm transition-all duration-300 flex items-center justify-center gap-2"
          >
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? t('appointments.cancel') : t('appointments.book_new')}
          </button>
        )}
      </div>

      {isOffline && (
        <div className="mb-6 p-4 bg-orange-100 border-l-4 border-orange-500 rounded-r-2xl flex items-center gap-3 text-orange-800 shadow-sm animate-in fade-in">
          <WifiOff className="h-5 w-5 shrink-0" />
          <div>
            <h3 className="font-bold">You are currently offline</h3>
            <p className="text-sm">Appointments will be queued and booked automatically when your connection is restored.</p>
          </div>
        </div>
      )}

      {error && !facError && (
        <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-2 text-destructive text-sm font-bold shadow-sm">
          <AlertCircle className="h-5 w-5" /> {error}
        </div>
      )}

      {facError && (
        <div className="mb-6 p-6 bg-card border border-destructive/20 rounded-3xl flex flex-col items-center gap-4 text-center shadow-soft">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div>
            <h3 className="text-lg font-bold text-foreground">Unable to load facilities.</h3>
            <p className="text-muted-foreground text-sm mt-1">Please try again to book an appointment.</p>
          </div>
          <button onClick={() => window.location.reload()} className="px-6 py-2 bg-primary text-white font-bold rounded-full hover:bg-primary/90 transition-colors">
            Retry
          </button>
        </div>
      )}

      {/* Success View */}
      {successAppt && (
        <div className="bg-card p-10 rounded-3xl border border-border mb-10 shadow-soft max-w-2xl mx-auto text-center animate-in zoom-in-95 fade-in duration-300">
          <div className="flex justify-center mb-6">
            {successAppt.isOfflineQueued ? (
              <div className="h-20 w-20 bg-orange-100 rounded-full flex items-center justify-center border-4 border-orange-200">
                <WifiOff className="h-10 w-10 text-orange-600" />
              </div>
            ) : (
              <div className="h-20 w-20 bg-amber-100 rounded-full flex items-center justify-center border-4 border-amber-200 animate-pulse">
                <Hourglass className="h-10 w-10 text-amber-600" />
              </div>
            )}
          </div>
          <h2 className="text-3xl font-extrabold text-foreground mb-2">
            {successAppt.isOfflineQueued ? 'Appointment Queued' : 'Appointment Booked'}
          </h2>
          <p className="text-muted-foreground font-medium mb-4">
            {successAppt.isOfflineQueued 
              ? 'Your request has been saved locally and will sync when online.' 
              : 'Your appointment request has been submitted successfully.'}
          </p>
          <span className={`inline-block border text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider mb-8 ${successAppt.isOfflineQueued ? 'bg-orange-100 text-orange-700 border-orange-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>
            {successAppt.isOfflineQueued ? '📡 Waiting for Connection' : '⏳ Waiting for Hospital Acceptance'}
          </span>

          <div className="bg-muted p-6 rounded-2xl text-left flex flex-col gap-3 mb-8 border border-border">
            <div className="flex justify-between items-center pb-3 border-b border-border">
              <span className="text-muted-foreground font-semibold">Hospital</span>
              <span className="text-foreground font-bold">{facilities.find(f => f.id === successAppt.facility_id)?.name || 'Facility'}</span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-border">
              <span className="text-muted-foreground font-semibold">Doctor</span>
              <span className="text-foreground font-bold">{doctors.find(d => d.id === successAppt.doctor_id)?.name || 'Doctor'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground font-semibold">Requested Time</span>
              <span className="text-foreground font-bold text-primary">{successAppt.preferred_date} at {successAppt.preferred_time}</span>
            </div>
          </div>

          <div className="flex gap-4 justify-center">
            <button 
              onClick={() => setSuccessAppt(null)}
              className="bg-muted text-muted-foreground font-bold py-3 px-6 rounded-full hover:bg-muted-foreground/10 transition-colors"
            >
              Back to Appointments
            </button>
          </div>
        </div>
      )}

      {/* Booking Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="bg-card p-8 rounded-3xl border border-border mb-10 space-y-6 shadow-soft animate-in slide-in-from-top-4 fade-in duration-300">
          <h3 className="font-extrabold text-foreground text-xl mb-2">{t('appointments.book_new')}</h3>
          {isEscalatedFinal && (
            <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-3 text-destructive text-sm font-bold shadow-sm">
              <AlertCircle className="h-6 w-6 shrink-0" />
              This appointment is flagged as an AI Escalation ({urgencyFinal}) and will be prioritized by the hospital.
            </div>
          )}
          
          <div>
            <label className="block text-sm font-bold text-card-foreground mb-2 flex items-center gap-1.5"><Building2 className="h-4 w-4 text-primary" /> Facility *</label>
            <select
              className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-4 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-sm"
              value={formData.facility_id}
              onChange={(e) => setFormData({ ...formData, facility_id: e.target.value })}
              required
            >
              <option value="">Select a hospital or clinic</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>{f.name} ({f.type})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-2 flex items-center gap-1.5"><Stethoscope className="h-4 w-4 text-primary" /> Specialization *</label>
              <select
                className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-4 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-sm disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
                value={formData.specialization}
                onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                required
                disabled={!formData.facility_id || specializations.length === 0}
              >
                <option value="">{formData.facility_id ? 'Select specialization' : 'Select facility first'}</option>
                {specializations.map((spec, idx) => (
                  <option key={idx} value={spec}>{spec}</option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5"><User className="h-4 w-4 text-primary" /> Doctor *</span>
                {docLoading && <span className="text-xs text-primary animate-pulse">Loading doctors...</span>}
              </label>
              
              {docError ? (
                <div className="w-full px-5 py-3 rounded-2xl border border-destructive/30 bg-destructive/5 text-destructive text-sm font-medium flex items-center justify-between">
                  <span>Unable to load doctors. Try again.</span>
                  <button type="button" onClick={() => loadDoctors(formData.facility_id, formData.specialization)} className="text-xs font-bold underline">Retry</button>
                </div>
              ) : formData.specialization && doctors.length === 0 && !docLoading ? (
                <div className="w-full px-5 py-3 rounded-2xl border border-border bg-muted/50 text-muted-foreground text-sm font-medium">
                  No doctors available for this specialization.
                </div>
              ) : (
                <select
                  className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-4 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-sm disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed"
                  value={formData.doctor_id}
                  onChange={(e) => setFormData({ ...formData, doctor_id: e.target.value })}
                  required
                  disabled={!formData.specialization || doctors.length === 0 || docLoading}
                >
                  <option value="">{formData.specialization ? 'Select a doctor' : 'Select specialization first'}</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.name} {doc.consultation_fee ? `(₹${doc.consultation_fee})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-2 flex items-center gap-1.5"><Calendar className="h-4 w-4 text-primary" /> Date *</label>
              <DatePicker
                selected={formData.preferred_date ? new Date(formData.preferred_date) : null}
                onChange={(date) => {
                  if (date) {
                    const offset = date.getTimezoneOffset();
                    const localDate = new Date(date.getTime() - (offset*60*1000));
                    setFormData({ ...formData, preferred_date: localDate.toISOString().split('T')[0] });
                  } else {
                    setFormData({ ...formData, preferred_date: '' });
                  }
                }}
                minDate={new Date()}
                className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-4 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-sm"
                placeholderText="Select a date"
                required
                dateFormat="yyyy-MM-dd"
                wrapperClassName="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-2 flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary" /> Time *</label>
              <input
                type="time"
                className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-4 focus:ring-primary/20 focus:border-primary outline-none transition-all shadow-sm"
                value={formData.preferred_time}
                onChange={(e) => setFormData({ ...formData, preferred_time: e.target.value })}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !formData.doctor_id}
            className="w-full bg-primary text-primary-foreground font-bold py-4 px-6 rounded-2xl hover:bg-brand-hover hover:-translate-y-0.5 transition-all shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
          >
            {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Calendar className="h-5 w-5" />}
            {submitting ? t('common.loading') : t('appointments.book_btn')}
          </button>
        </form>
      )}

      {!showForm && !successAppt && (
        <>
          {/* Upcoming Appointment Reminders Section */}
          {appointmentReminders.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 bg-violet-100 rounded-lg flex items-center justify-center">
                  <Bell className="h-4 w-4 text-violet-600" />
                </div>
                <h2 className="text-lg font-extrabold text-foreground">Appointment Reminders</h2>
                <span className="bg-violet-100 text-violet-700 text-xs font-bold px-2.5 py-1 rounded-full">{appointmentReminders.length}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appointmentReminders.map((rem) => (
                  <div key={rem.id} className="bg-gradient-to-br from-violet-50 to-indigo-50 p-5 rounded-2xl border border-violet-200 flex items-start gap-4 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="bg-violet-100 p-3 rounded-xl flex-shrink-0">
                      <RefreshCw className="h-5 w-5 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-200 text-violet-800 uppercase tracking-wider">
                          {rem.appointment?.is_reappointment ? 'Follow-up' : 'Upcoming'}
                        </span>
                      </div>
                      <p className="font-bold text-foreground text-sm truncate">
                        {rem.appointment?.doctor_name ? `Dr. ${rem.appointment.doctor_name}` : 'Doctor'}
                        {rem.appointment?.doctor_specialization ? ` — ${rem.appointment.doctor_specialization}` : ''}
                      </p>
                      <p className="text-xs text-muted-foreground font-medium mt-0.5">
                        {rem.appointment?.facility_name || 'Facility'}
                      </p>
                      <p className="text-xs text-violet-700 font-semibold mt-1.5 flex items-center gap-1">
                        <Calendar className="h-3 w-3" /> {rem.appointment?.preferred_date} at {rem.appointment?.preferred_time}
                      </p>
                      {rem.appointment?.reappointment_note && (
                        <p className="text-[11px] text-violet-600 mt-1 italic">{rem.appointment.reappointment_note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {queuedAppointments.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <div className="h-8 w-8 bg-orange-100 rounded-lg flex items-center justify-center">
                  <WifiOff className="h-4 w-4 text-orange-600" />
                </div>
                <h2 className="text-lg font-extrabold text-foreground">Queued Appointments (Offline)</h2>
                <span className="bg-orange-100 text-orange-700 text-xs font-bold px-2.5 py-1 rounded-full">{queuedAppointments.length}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {queuedAppointments.map((item) => (
                  <div key={item.key} className="bg-orange-50/50 p-5 rounded-2xl border border-orange-200 border-dashed flex flex-col gap-3">
                    <div className="flex justify-between items-center pb-2 border-b border-orange-200/50">
                      <span className="text-xs font-bold text-orange-700 uppercase">Will sync when online</span>
                    </div>
                    <div className="space-y-1 text-sm text-orange-900 font-medium">
                      <p>Date: {item.value.preferred_date}</p>
                      <p>Time: {item.value.preferred_time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {appointments.length === 0 ? (
            <div className="bg-card p-12 rounded-3xl border border-border text-center shadow-sm">
              <div className="bg-muted inline-block p-5 rounded-full mb-4">
                <Calendar className="h-12 w-12 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm font-semibold">{t('appointments.no_appointments')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {appointments.map((appt) => (
                <div key={appt.id} className={`bg-card p-6 rounded-3xl border flex flex-col justify-between gap-4 shadow-sm hover:shadow-soft transition-all duration-300 group transform hover:-translate-y-1 ${appt.is_reappointment ? 'border-violet-200 hover:border-violet-400' : 'border-border hover:border-primary/40'}`}>
                  <div>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="font-extrabold text-foreground text-lg">{t('dashboard.appt_with')} {appt.doctor?.name || 'Doctor'}</p>
                          {appt.is_reappointment && (
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 border border-violet-200 uppercase tracking-wider flex items-center gap-0.5">
                              <RefreshCw className="h-2.5 w-2.5" /> Follow-up
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-primary font-bold">{appt.doctor?.specialization}</p>
                        {appt.reappointment_note && (
                          <p className="text-xs text-violet-600 italic mt-0.5">{appt.reappointment_note}</p>
                        )}
                      </div>
                      <span className={`text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider ${statusColors[appt.status] || ''}`}>
                        {t(`appointments.status.${appt.status}`) || appt.status}
                      </span>
                    </div>
                    
                    <div className="space-y-2 mt-4 bg-muted/40 p-3 rounded-2xl">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                        <Building2 className="h-4 w-4 shrink-0 text-primary" /> 
                        <span className="truncate">{appt.facility?.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                        <Clock className="h-4 w-4 shrink-0 text-primary" /> 
                        <span>{appt.preferred_date} {t('dashboard.at')} {appt.preferred_time}</span>
                      </div>
                    </div>

                    {appt.status === 'REJECTED' && appt.decline_reason && (
                      <div className="mt-4 text-sm text-destructive bg-destructive/10 p-3 rounded-xl border border-destructive/20 font-medium">
                        <span className="font-bold block mb-0.5">{t('appointments.declined_reason')}</span> {appt.decline_reason}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-end mt-2 pt-4 border-t border-border">
                    {appt.status === 'PENDING' && (
                      <button
                        onClick={() => handleCancel(appt.id)}
                        className="text-muted-foreground hover:text-destructive text-sm font-bold transition bg-muted hover:bg-destructive/10 px-4 py-2 rounded-full"
                      >
                        {t('appointments.cancel')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Appointments;
