import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { Mic, HeartPulse, ArrowRight, MessageSquare, MapPin, Calendar, Users, PhoneCall, Building2 } from 'lucide-react';
import useVoiceAssistant from '../hooks/useVoiceAssistant';
import VoiceModal from '../components/VoiceModal';
import VoiceOnboarding from '../components/VoiceOnboarding';

const LandingPage = () => {
  const { t } = useTranslation();
  const { isActive, isListening, isProcessing, error, transcript, processingSteps, startListening, closeVoice } = useVoiceAssistant();

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans text-foreground">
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
      <header className="bg-card border-b border-border sticky top-0 z-50 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[5rem] py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
            <div className="bg-primary/10 p-1.5 md:p-2 rounded-xl">
              <HeartPulse className="text-primary h-6 w-6 md:h-8 md:w-8" />
            </div>
            <span className="text-xl md:text-2xl font-bold text-primary tracking-tight">ArogyaMitra</span>
          </div>
          <nav className="hidden md:flex gap-8">
            <Link to="/find-care" className="text-sm text-muted-foreground hover:text-primary font-semibold transition-colors">{t('nav.find_care')}</Link>
            <Link to="/appointments" className="text-sm text-muted-foreground hover:text-primary font-semibold transition-colors">{t('nav.appointments')}</Link>
          </nav>
          <div className="flex items-center gap-2 md:gap-5 flex-shrink max-w-full">
            <LanguageSwitcher />
            <Link to="/emergency" className="text-destructive font-bold hover:text-red-700 text-xs md:text-sm flex items-center gap-1 transition-colors flex-shrink-0">
              <PhoneCall className="h-4 w-4" /> <span className="hidden sm:inline">{t('common.emergency')}</span>
            </Link>
            <Link to="/login" className="hidden sm:inline-flex h-10 px-6 items-center justify-center bg-primary text-white text-sm font-bold rounded-full transition-all duration-300 hover:bg-brand-hover">
              {t('login')}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center p-4 md:p-6 text-center w-full mt-4 md:mt-12 mb-16">
        <VoiceOnboarding />
        <div className="max-w-4xl mx-auto mt-4 md:mt-8 w-full">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 text-primary font-bold text-xs mb-6 md:mb-8 border border-secondary/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            {t('landing.pill')}
          </div>
          
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-extrabold text-foreground leading-[1.2] tracking-tight mb-6">
            {t('landing.hero_title')}
            <span className="relative inline-block mx-2">
              <span className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary blur opacity-40 rounded-2xl"></span>
              <span className="relative z-10 text-white bg-gradient-to-r from-primary to-secondary px-4 py-1 md:px-6 md:py-2 rounded-2xl shadow-xl -rotate-2 inline-block transform hover:scale-105 hover:rotate-0 transition-all duration-300">
                {t('landing.hero_title_highlight')}
              </span>
            </span> 
            <br className="hidden md:block mt-2" /> {t('landing.hero_title_end')}
          </h1>
          
          <p className="text-lg md:text-xl text-foreground mb-3 max-w-2xl mx-auto font-semibold">
            {t('landing.hero_subtitle')}
          </p>

          <p className="text-sm md:text-base text-muted-foreground mb-10 max-w-xl mx-auto font-medium">
            {t('landing.hero_desc')}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 md:gap-4 w-full justify-center items-center mt-6">
            <Link to="/find-care" className="h-12 md:h-14 px-6 md:px-8 inline-flex items-center justify-center bg-primary text-white text-sm md:text-base font-bold rounded-full hover:bg-brand-hover transition-all duration-300 gap-2 w-full sm:w-auto shadow-sm">
              {t('landing.find_care_btn')} <ArrowRight className="h-5 w-5" />
            </Link>
            
            <button 
              onClick={() => {
                if (window.speechSynthesis) {
                  window.speechSynthesis.cancel();
                }
                startListening();
              }}
              className="h-12 md:h-14 px-6 md:px-8 inline-flex items-center justify-center text-sm md:text-base font-bold rounded-full border-2 transition-all duration-300 gap-2 w-full sm:w-auto shadow-sm bg-card text-foreground border-border hover:border-primary hover:text-primary"
            >
              <Mic className="h-5 w-5 text-primary" /> 
              {t('landing.speak_btn')}
            </button>
          </div>
        </div>

        {/* 4 Feature Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mt-16 md:mt-24 max-w-6xl mx-auto w-full">
          {[
            { icon: <MessageSquare className="h-8 w-8 text-primary" />, title: t('landing.features.speak_title'), desc: t('landing.features.speak_desc'), color: 'bg-primary/10' },
            { icon: <MapPin className="h-8 w-8 text-secondary" />, title: t('landing.features.find_title'), desc: t('landing.features.find_desc'), color: 'bg-secondary/10' },
            { icon: <Calendar className="h-8 w-8 text-accent" />, title: t('landing.features.book_title'), desc: t('landing.features.book_desc'), color: 'bg-accent/10' },
            { icon: <Users className="h-8 w-8 text-primary" />, title: t('landing.features.connect_title'), desc: t('landing.features.connect_desc'), color: 'bg-primary/10' }
          ].map((item, idx) => (
            <div key={idx} className="bg-card p-8 rounded-2xl border border-border flex flex-col items-start gap-4 hover:border-primary/50 transition-all duration-300 text-left">
              <div className={`h-16 w-16 ${item.color} rounded-2xl flex items-center justify-center mb-2`}>
                {item.icon}
              </div>
              <h3 className="font-bold text-foreground text-lg">{item.title}</h3>
              <p className="text-muted-foreground text-sm font-medium">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Rural Healthcare Section */}
        <div className="w-full bg-muted mt-24 py-20 px-6">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-extrabold text-foreground mb-4">{t('landing.rural.title')}</h2>
            <p className="text-lg text-muted-foreground font-medium mb-16 max-w-2xl mx-auto">
              {t('landing.rural.desc')}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-card p-8 rounded-2xl border border-border text-left">
                <div className="flex items-center gap-2 mb-6">
                  <Users className="h-6 w-6 text-primary" />
                  <h3 className="text-xl font-bold text-foreground">{t('landing.rural.citizen')}</h3>
                </div>
                <ul className="space-y-4 text-muted-foreground font-semibold">
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-primary" /> {t('landing.rural.citizen_f1')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-primary" /> {t('landing.rural.citizen_f2')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-primary" /> {t('landing.rural.citizen_f3')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-primary" /> {t('landing.rural.citizen_f4')}</li>
                </ul>
              </div>

              <div className="bg-card p-8 rounded-2xl border border-border text-left">
                <div className="flex items-center gap-2 mb-6">
                  <HeartPulse className="h-6 w-6 text-accent" />
                  <h3 className="text-xl font-bold text-foreground">{t('landing.rural.worker')}</h3>
                </div>
                <ul className="space-y-4 text-muted-foreground font-semibold">
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-accent" /> {t('landing.rural.worker_f1')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-accent" /> {t('landing.rural.worker_f2')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-accent" /> {t('landing.rural.worker_f3')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-accent" /> {t('landing.rural.worker_f4')}</li>
                </ul>
              </div>

              <div className="bg-card p-8 rounded-2xl border border-border text-left">
                <div className="flex items-center gap-2 mb-6">
                  <Building2 className="h-6 w-6 text-secondary" />
                  <h3 className="text-xl font-bold text-foreground">{t('landing.rural.facility')}</h3>
                </div>
                <ul className="space-y-4 text-muted-foreground font-semibold">
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-secondary" /> {t('landing.rural.facility_f1')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-secondary" /> {t('landing.rural.facility_f2')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-secondary" /> {t('landing.rural.facility_f3')}</li>
                  <li className="flex items-center gap-2"><ArrowRight className="h-4 w-4 text-secondary" /> {t('landing.rural.facility_f4')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Care Ecosystem Section */}
        <div className="w-full mt-24 px-6 max-w-6xl mx-auto">
          <h2 className="text-3xl font-extrabold text-foreground mb-4">{t('landing.ecosystem.title')}</h2>
          <div className="mt-12 overflow-x-auto pb-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-2 min-w-max md:min-w-0">
              {[
                t('landing.ecosystem.village'), 
                t('landing.ecosystem.aam'), 
                t('landing.ecosystem.phc'), 
                t('landing.ecosystem.chc'), 
                t('landing.ecosystem.hospital'), 
                t('landing.ecosystem.specialist')
              ].map((level, idx, arr) => (
                <React.Fragment key={idx}>
                  <div className="bg-primary/5 border border-primary/20 text-primary font-bold px-6 py-3 rounded-full shadow-sm text-lg">
                    {level}
                  </div>
                  {idx < arr.length - 1 && (
                    <ArrowRight className="h-6 w-6 text-muted-foreground rotate-90 md:rotate-0" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

      </main>
    </div>
  );
};

export default LandingPage;

