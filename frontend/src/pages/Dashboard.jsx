import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { useUserLocation } from '../context/LocationContext';
import api from '../api/axios';
import {
  Search, Calendar, FileText, Bell, PhoneCall, HeartPulse,
  MapPin, Clock, Loader2, ChevronRight, Pill, AlertCircle, Mic, MessageSquare, RefreshCw
} from 'lucide-react';
import useVoiceAssistant from '../hooks/useVoiceAssistant';
import VoiceModal from '../components/VoiceModal';
import HomeRemedyChat from '../components/HomeRemedyChat';

const Dashboard = () => {
  const { user } = useAuth();
  const { location: geoLoc } = useUserLocation();
  const { t } = useTranslation();
  const { isActive, isListening, isProcessing, error, transcript, processingSteps, startListening, closeVoice } = useVoiceAssistant();
  const [appointments, setAppointments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [appointmentReminders, setAppointmentReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptRes, reminderRes, apptReminderRes] = await Promise.allSettled([
          api.get('/appointments/'),
          api.get('/medicine-reminders'),
          api.get('/appointment-reminders'),
        ]);
        if (apptRes.status === 'fulfilled') setAppointments(apptRes.value.data);
        if (reminderRes.status === 'fulfilled') setReminders(reminderRes.value.data);
        if (apptReminderRes.status === 'fulfilled') setAppointmentReminders(apptReminderRes.value.data);
      } catch (err) {
        console.error('Dashboard data fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const profileName = user?.profile?.full_name || 'User';
  let locationDisplay = '';
  if (geoLoc && geoLoc.addressStr) {
    locationDisplay = geoLoc.addressStr;
  } else if (user?.profile?.village_town) {
    locationDisplay = `${user.profile.village_town}, ${user.profile.district}`;
  }

  const quickActions = [
    { icon: <Search className="h-6 w-6 text-primary" />, bg: 'bg-primary/10', label: t('dashboard.find_hospital'), path: '/find-care' },
    { icon: <Calendar className="h-6 w-6 text-secondary-foreground" />, bg: 'bg-secondary/20', label: t('nav.appointments'), path: '/appointments' },
    { icon: <FileText className="h-6 w-6 text-accent" />, bg: 'bg-accent/10', label: t('dashboard.health_records'), path: '/health-records' },
    { icon: <Bell className="h-6 w-6 text-destructive" />, bg: 'bg-destructive/10', label: t('dashboard.reminders'), path: '/reminders', badge: appointmentReminders.length },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full p-12">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 pt-8 max-w-7xl mx-auto bg-background min-h-full font-sans relative">
      <VoiceModal 
        isActive={isActive}
        isListening={isListening}
        isProcessing={isProcessing}
        transcript={transcript}
        error={error}
        processingSteps={processingSteps}
        onClose={closeVoice}
        startListening={startListening}
      />

      {/* Header */}
      <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight leading-tight mb-2">
            {t('dashboard.greeting')}, {profileName}
          </h1>
          <p className="text-muted-foreground font-semibold flex items-center gap-1.5 text-sm">
            {locationDisplay ? <><MapPin className="h-4 w-4 text-primary" /> {locationDisplay}</> : t('dashboard.welcome_msg')}
          </p>
        </div>
      </div>

      {/* Hero Voice CTA */}
      <div className="bg-primary/5 border border-primary/20 rounded-3xl p-8 mb-12 text-center flex flex-col items-center justify-center max-w-3xl mx-auto shadow-sm">
        <h2 className="text-2xl md:text-3xl font-extrabold text-foreground mb-3">{t('dashboard.help_today')}</h2>
        <p className="text-muted-foreground font-medium mb-8">{t('dashboard.tap_mic')}</p>
        
        <button
          onClick={startListening}
          className="h-20 w-20 bg-primary text-white rounded-full flex items-center justify-center shadow-soft hover:shadow-lg hover:scale-105 transition-all duration-300"
        >
          <Mic className="h-8 w-8" />
        </button>
      </div>

      {/* Quick Actions */}
      <h3 className="text-xl font-extrabold text-foreground mb-6">{t('dashboard.quick_actions')}</h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-12">
        {quickActions.map((action, idx) => (
          <Link
            key={idx}
            to={action.path}
            className="bg-card border border-border p-5 md:p-6 rounded-3xl flex flex-col items-start gap-4 hover:border-primary/40 hover:shadow-soft transition-all duration-300 group overflow-hidden relative"
          >
            {action.badge > 0 && (
              <span className="absolute top-3 right-3 h-5 min-w-[20px] px-1 bg-destructive text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in-50">
                {action.badge}
              </span>
            )}
            <div className={`h-12 w-12 ${action.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>
              {action.icon}
            </div>
            <p className="text-base md:text-lg font-bold text-card-foreground group-hover:text-primary transition-colors w-full break-words break-all sm:break-normal">{action.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
        {/* Upcoming Appointments */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-card-foreground tracking-tight flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              {t('dashboard.upcoming_appts')}
            </h2>
            <Link to="/appointments" className="text-primary text-sm font-bold flex items-center hover:text-brand-hover transition-colors bg-primary/10 px-3 py-1.5 rounded-full">
              {t('dashboard.view_all')} <ChevronRight className="h-4 w-4 ml-0.5" />
            </Link>
          </div>
          {appointments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <div className="bg-muted p-4 rounded-full mb-4">
                <Calendar className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground font-medium mb-5">{t('dashboard.no_upcoming_appts')}</p>
              <Link to="/appointments" className="h-10 px-6 inline-flex items-center justify-center bg-primary text-primary-foreground text-sm font-bold rounded-full hover:bg-brand-hover transition-colors shadow-sm">
                {t('dashboard.book_first_appt')}
              </Link>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col">
              {appointments.slice(0, 3).map((appt, idx) => (
                <div key={appt.id} className="p-4 rounded-2xl bg-muted/30 border border-muted flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="bg-white p-2.5 rounded-xl border border-border shadow-sm">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-bold text-foreground text-sm mb-0.5">{t('dashboard.appt_with')} {appt.doctor?.name || 'Doctor'}</p>
                        {appt.is_reappointment && (
                          <span className="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-violet-100 text-violet-700 border border-violet-200 uppercase tracking-wider flex items-center gap-0.5">
                            <RefreshCw className="h-2 w-2" /> Follow-up
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">
                        {appt.preferred_date} {t('dashboard.at')} {appt.preferred_time}
                      </p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-wider self-start sm:self-auto ${
                    appt.status === 'CONFIRMED' ? 'bg-accent/10 text-accent border border-accent/20' :
                    appt.status === 'PENDING' ? 'bg-amber-100 text-amber-700 border border-amber-200' :
                    appt.status === 'CANCELLED' ? 'bg-destructive/10 text-destructive border border-destructive/20' :
                    'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}>
                    {appt.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Reminders */}
        <div className="bg-card border border-border rounded-3xl p-6 shadow-sm hover:shadow-soft transition-shadow duration-300 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-card-foreground tracking-tight flex items-center gap-2">
              <Pill className="h-5 w-5 text-accent" />
              {t('dashboard.medicine_reminders')}
            </h2>
            <Link to="/reminders" className="text-accent text-sm font-bold flex items-center hover:text-green-700 transition-colors bg-accent/10 px-3 py-1.5 rounded-full">
              {t('dashboard.view_all')} <ChevronRight className="h-4 w-4 ml-0.5" />
            </Link>
          </div>
          {reminders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <div className="bg-muted p-4 rounded-full mb-4">
                <Pill className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground font-medium mb-5">{t('dashboard.no_active_reminders')}</p>
              <Link to="/reminders" className="h-10 px-6 inline-flex items-center justify-center bg-accent text-accent-foreground text-sm font-bold rounded-full hover:bg-green-700 transition-colors shadow-sm">
                {t('dashboard.add_reminder')}
              </Link>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col">
              {reminders.slice(0, 3).map((r, idx) => (
                <div key={r.id} className="p-4 rounded-2xl bg-muted/30 border border-muted flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded-xl border border-border shadow-sm">
                      <Pill className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm mb-0.5">{r.medicine_name}</p>
                      <p className="text-xs text-muted-foreground font-medium">{r.frequency} • {r.dosage}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Home Remedy Chat FAB (Above Mic) */}
      <button
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-6 md:bottom-10 md:right-10 h-16 w-16 rounded-full bg-card text-primary shadow-soft hover:shadow-lg transition-all duration-300 z-40 flex items-center justify-center border border-border hover:-translate-y-1 group"
        title="Home Remedy Chat"
      >
        <MessageSquare className="h-6 w-6 group-hover:scale-110 transition-transform" />
      </button>

      {/* Home Remedy Chat UI */}
      {isChatOpen && <HomeRemedyChat onClose={() => setIsChatOpen(false)} />}
    </div>
  );
};

export default Dashboard;

