import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/axios';
import { useTranslation } from 'react-i18next';
import {
  MapPin, Clock, Phone, ShieldCheck, Loader2, AlertCircle,
  Navigation, Building2, Stethoscope, Search, Route, Mic, ArrowRight, HeartPulse, Activity, WifiOff
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useUserLocation } from '../context/LocationContext';
import useVoiceAssistant from '../hooks/useVoiceAssistant';
import VoiceModal from '../components/VoiceModal';
import { saveToOfflineStore, loadFromOfflineStore, haversineDistance, STORES } from '../utils/offlineStorage';

// Fix Leaflet's default icon path issues in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom Icons for User, Verified, and External
const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const verifiedIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-black.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const externalIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const selectedIcon = L.divIcon({
  className: 'custom-selected-marker',
  html: `
    <div style="position: relative; width: 25px; height: 41px; left: -12px; top: -41px;">
      <img src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png" style="position: absolute; left: 0; top: 0; width: 41px; height: 41px;" />
      <img src="https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png" class="marker-bounce" style="position: absolute; left: 0; top: 0; width: 25px; height: 41px;" />
    </div>
  `,
  iconSize: [0, 0]
});

const MapUpdater = ({ facilities, userLocation, selectedFacilityId }) => {
  const map = useMap();
  
  useEffect(() => {
    if (selectedFacilityId) {
      const selectedFac = facilities?.find(f => f.id === selectedFacilityId);
      if (selectedFac && selectedFac.latitude && selectedFac.longitude) {
        map.flyTo([selectedFac.latitude, selectedFac.longitude], 16, { duration: 1.2 });
        return;
      }
    }

    if (!facilities || facilities.length === 0) {
      if (userLocation) map.setView(userLocation, 13);
      return;
    }

    const bounds = L.latLngBounds();
    if (userLocation) bounds.extend(userLocation);
    
    let hasValidPoints = false;
    facilities.forEach(fac => {
      if (fac.latitude && fac.longitude) {
        bounds.extend([fac.latitude, fac.longitude]);
        hasValidPoints = true;
      }
    });

    if (hasValidPoints || userLocation) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [facilities, userLocation, map, selectedFacilityId]);
  
  return null;
};

const CATEGORIES = [
  { key: 'fever', level: 'PHC', specialty: 'General', icon: <Activity className="h-6 w-6 text-primary" /> },
  { key: 'child_care', level: 'AAM', specialty: 'Pediatrics', icon: <HeartPulse className="h-6 w-6 text-accent" /> },
  { key: 'maternal_care', level: 'CHC', specialty: 'Gynecology', icon: <Users className="h-6 w-6 text-secondary" /> },
  { key: 'diabetes', level: 'PHC', specialty: 'General', icon: <Activity className="h-6 w-6 text-primary" /> },
  { key: 'blood_pressure', level: 'AAM', specialty: 'Cardiology', icon: <HeartPulse className="h-6 w-6 text-accent" /> },
  { key: 'injury', level: 'EMERGENCY', specialty: 'Orthopedics', careType: 'emergency', icon: <AlertCircle className="h-6 w-6 text-destructive" /> },
  { key: 'mental', level: 'CHC', specialty: 'Psychiatry', icon: <Stethoscope className="h-6 w-6 text-secondary" /> },
  { key: 'other', level: 'HOSPITAL', specialty: null, icon: <Building2 className="h-6 w-6 text-primary" /> },
];

function Users(props) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}

const CARE_PATH = ['AAM', 'PHC', 'CHC', 'HOSPITAL', 'SPECIALIST'];

const FindCare = () => {
  const { t } = useTranslation();
  const { location: ctxLocation, loading: locLoading, error: locError, locationReady, refreshLocation } = useUserLocation();
  const location = useLocation();
  const { isActive, isListening, isProcessing, error: voiceError, transcript, processingSteps, startListening, closeVoice } = useVoiceAssistant();
  
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [geoStatus, setGeoStatus] = useState('');
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  
  const [userLocation, setUserLocation] = useState(null);
  const [selectedConcern, setSelectedConcern] = useState(null);
  const [recommendedLevel, setRecommendedLevel] = useState(null);

  const voiceState = location.state || {};
  const isHighPriority = voiceState.priority === 'high';
  const requestedSymptom = voiceState.symptom;
  
  const [currentSpecialty, setCurrentSpecialty] = useState(voiceState.specialty && voiceState.specialty !== 'None' ? voiceState.specialty : null);
  const [currentCareType, setCurrentCareType] = useState(voiceState.careType || null);
  const [selectedFacilityId, setSelectedFacilityId] = useState(null);

  // Track online/offline status in real-time
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if ((voiceState.fromVoice || voiceState.assessment_completed) && currentSpecialty) {
      handleCategorySelect({ key: currentSpecialty, level: 'HOSPITAL', specialty: currentSpecialty, careType: currentCareType });
    }
  }, [voiceState]);

  // We no longer need Effect 1 (navigator.geolocation) here since LocationContext handles it.

  // Effect 2: Fetch data when location OR specialty changes — with offline fallback & auto-sync
  useEffect(() => {
    // If context is still loading the first location, wait
    if (locLoading) return;

    const fetchData = async () => {
      setLoading(true);
      setError('');

      // --- OFFLINE PATH ---
      if (!navigator.onLine) {
        console.log('[FINDCARE] Offline — loading facilities from IndexedDB');
        try {
          let cached = await loadFromOfflineStore(STORES.FACILITIES);
          if (cached && cached.length > 0) {
            // Recalculate distances using current GPS location
            if (ctxLocation) {
              cached = cached.map(f => ({
                ...f,
                distance: (f.latitude && f.longitude) 
                  ? haversineDistance(ctxLocation.latitude, ctxLocation.longitude, f.latitude, f.longitude)
                  : null
              }));
              cached.sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
            }
            setFacilities(cached);
          } else {
            setError('No offline data available. Connect to the internet to load facilities.');
          }
        } catch (err) {
          setError('Failed to load offline data');
        }
        setLoading(false);
        return;
      }

      // --- ONLINE PATH ---
      if (!locationReady || !ctxLocation) {
        // Fallback if location is denied or failed
        try {
          const res = await api.get('/facilities/');
          setFacilities(res.data);
          // Auto-sync to IndexedDB for offline use
          await saveToOfflineStore(STORES.FACILITIES, res.data);
        } catch (err) {
          setError('Failed to load facilities');
        }
        setLoading(false);
        return;
      }

      try {
        const params = { latitude: ctxLocation.latitude, longitude: ctxLocation.longitude, radius: 25 };
        if (currentSpecialty) params.specialty = currentSpecialty;
        if (currentCareType) params.care_type = currentCareType;
        
        const res = await api.get('/facilities/nearby', { params });
        setFacilities(res.data);
        // Auto-sync: always save the full facility list for offline use
        try {
          const fullRes = await api.get('/facilities/');
          await saveToOfflineStore(STORES.FACILITIES, fullRes.data);
        } catch (_) {
          // At minimum, cache the nearby results
          await saveToOfflineStore(STORES.FACILITIES, res.data);
        }
      } catch (err) {
        try {
          const res = await api.get('/facilities/');
          setFacilities(res.data);
          await saveToOfflineStore(STORES.FACILITIES, res.data);
        } catch (e) {
          setError('Failed to load data');
        }
      }
      setLoading(false);
    };

    fetchData();
  }, [locationReady, ctxLocation, currentSpecialty, currentCareType, isOffline]);

  const handleCategorySelect = (cat) => {
    setSelectedConcern(cat.key);
    setRecommendedLevel(cat.level);
    if (cat.specialty !== undefined) {
      setCurrentSpecialty(cat.specialty);
      setCurrentCareType(cat.careType || null);
    }
    setSearchQuery('');
  };

  const filteredFacilities = facilities.filter((f) => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase()) || f.type.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = recommendedLevel ? f.type.toUpperCase() === recommendedLevel || f.type.toUpperCase().includes(recommendedLevel) : true;
    
    // If routing is active, prioritize exact level match, but show others if empty?
    // Let's just filter by level if selected, or show all if search is used.
    if (searchQuery) return matchesSearch;
    if (recommendedLevel) return matchesLevel || f.type.toUpperCase() === 'HOSPITAL'; // Always show hospitals as fallback
    return true;
  });

  const defaultCenter = ctxLocation ? [ctxLocation.latitude, ctxLocation.longitude] : [20.5937, 78.9629];

  if (locLoading || (loading && facilities.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 gap-3 min-h-[calc(100vh-80px)]">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-muted-foreground text-sm font-bold">
          {locLoading 
            ? t('find_care.detecting_loc') 
            : voiceState.voiceIntent === 'find_nearby_care'
              ? (currentSpecialty ? t('find_care.finding_nearby', { specialty: currentSpecialty }) : t('find_care.finding_default'))
              : t('common.loading')}
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-[calc(100vh-80px)] flex flex-col bg-background font-sans relative">
      <VoiceModal 
        isActive={isActive}
        isListening={isListening}
        isProcessing={isProcessing}
        transcript={transcript}
        error={voiceError}
        processingSteps={processingSteps}
        onClose={closeVoice}
        startListening={startListening}
      />

      {error && (
        <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-2 text-destructive text-sm font-bold shadow-sm">
          <AlertCircle className="h-5 w-5" /> {error}
        </div>
      )}

      {isOffline && (
        <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-3 text-amber-700 dark:text-amber-400 text-sm font-bold shadow-sm animate-in fade-in duration-300">
          <WifiOff className="h-5 w-5 shrink-0" />
          <div>
            <span className="block font-extrabold">Offline Mode</span>
            <span className="font-medium text-xs opacity-80">Showing cached hospitals with GPS-calculated distances. Data will auto-sync when you reconnect.</span>
          </div>
        </div>
      )}

      {/* State 1: Smart Routing Interface */}
      {!selectedConcern && !searchQuery ? (
        <div className="max-w-4xl mx-auto w-full pt-10">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-extrabold text-foreground mb-4">{t('find_care.page_title')}</h1>
            <p className="text-lg text-muted-foreground font-medium max-w-2xl mx-auto">
              {t('find_care.page_desc')}
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-6 mb-16 justify-center">
            <button 
              onClick={startListening}
              className="bg-primary text-white p-6 rounded-3xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col items-center gap-4 flex-1 max-w-xs"
            >
              <Mic className="h-10 w-10" />
              <span className="text-lg font-bold">{t('find_care.speak_concern')}</span>
            </button>
            <div className="bg-card border border-border p-6 rounded-3xl shadow-sm flex flex-col items-center gap-4 flex-1 max-w-xs justify-center relative">
              <Search className="h-10 w-10 text-muted-foreground" />
              <input 
                type="text" 
                placeholder={t('find_care.type_concern')}
                className="w-full text-center bg-transparent border-b-2 border-border focus:border-primary outline-none py-2 text-foreground font-bold"
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <h3 className="text-xl font-bold text-foreground mb-6">{t('find_care.quick_categories')}</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {CATEGORIES.map(cat => (
              <button 
                key={cat.key} 
                onClick={() => handleCategorySelect(cat)}
                className="bg-card border border-border p-4 md:p-5 rounded-2xl flex flex-col items-center gap-3 hover:border-primary/50 hover:shadow-soft transition-all text-center group"
              >
                <div className="bg-primary/5 p-3 rounded-xl group-hover:scale-110 transition-transform">{cat.icon}</div>
                <span className="font-bold text-card-foreground text-xs md:text-sm">{t(`find_care.categories.${cat.key}`)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* State 2: Results & Map */
        <div className="flex-1 flex flex-col h-full fade-in animate-in duration-300">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mb-2">
                {isHighPriority ? t('find_care.urgent_care') : (selectedConcern ? (t(`find_care.categories.${selectedConcern}`) ? t('find_care.care_for', { concern: t(`find_care.categories.${selectedConcern}`) }) : t('find_care.care_for', { concern: selectedConcern })) : t('find_care.search_results'))}
              </h1>
              {isHighPriority && requestedSymptom && (
                <p className="text-destructive font-bold mb-2 capitalize">{requestedSymptom.replace('_', ' ')} {t('find_care.detected')}</p>
              )}
              <button 
                onClick={() => { setSelectedConcern(null); setSearchQuery(''); setRecommendedLevel(null); }}
                className="text-primary text-sm font-bold flex items-center gap-1 hover:underline"
              >
                ← {t('find_care.back_to_categories')}
              </button>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder={t('find_care.search_placeholder')}
                  className="w-full pl-12 pr-4 py-3 rounded-full border border-border bg-card text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none shadow-sm"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (e.target.value !== '') {
                      setSelectedConcern(null);
                      setRecommendedLevel(null);
                    }
                  }}
                />
              </div>
              <button
                onClick={() => refreshLocation()}
                className="bg-secondary/10 text-secondary border border-secondary/20 hover:bg-secondary/20 p-3 rounded-full flex-shrink-0 transition flex items-center justify-center shadow-sm"
                title="Refresh Location"
              >
                <Navigation className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Care Path Visualization (Only if routed) */}
          {selectedConcern && recommendedLevel && (
            <div className="mb-8 bg-card border border-border rounded-3xl p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-muted-foreground uppercase tracking-widest mb-6">{t('find_care.recommended_care_path')}</h3>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-x-auto pb-4">
                {CARE_PATH.map((level, idx) => {
                  const isRecommended = level === recommendedLevel;
                  const isEmergency = level === 'EMERGENCY' && recommendedLevel === 'EMERGENCY';
                  return (
                    <React.Fragment key={level}>
                      <div className={`flex flex-col items-center gap-2 p-3 rounded-2xl min-w-[100px] border-2 transition-all ${
                        isRecommended 
                          ? 'border-primary bg-primary/10 shadow-soft scale-105' 
                          : isEmergency 
                            ? 'border-destructive bg-destructive/10'
                            : 'border-transparent opacity-60'
                      }`}>
                        {isRecommended && <ShieldCheck className="h-5 w-5 text-primary mb-1" />}
                        <span className={`font-bold text-sm ${isRecommended ? 'text-primary' : 'text-muted-foreground'}`}>{level}</span>
                      </div>
                      {idx < CARE_PATH.length - 1 && (
                        <ArrowRight className="h-5 w-5 text-border shrink-0 hidden sm:block" />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <p className="mt-4 text-sm font-bold text-foreground bg-primary/5 p-3 rounded-xl border border-primary/20 inline-block">
                {t('find_care.based_on_concern')} <span className="text-primary">{recommendedLevel}</span> {t('find_care.recommended_next_step')}
              </p>
            </div>
          )}

          {isHighPriority && (
            <div className="mb-8 bg-destructive/10 border-2 border-destructive/20 rounded-3xl p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <AlertCircle className="h-8 w-8 text-destructive shrink-0 mt-1" />
                <div>
                  <h3 className="text-lg font-black text-destructive mb-2 uppercase tracking-wide">{t('find_care.urgent_warning_title')}</h3>
                  <p className="text-sm text-foreground/90 font-medium mb-4 max-w-3xl leading-relaxed">
                    {t('find_care.urgent_warning_desc')}
                  </p>
                  <a href="tel:112" className="inline-flex items-center gap-2 bg-destructive text-destructive-foreground font-bold px-6 py-3 rounded-full hover:bg-destructive/90 transition-colors shadow-sm">
                    <Phone className="h-4 w-4" />
                    {t('find_care.emergency_help')} (112)
                  </a>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 min-h-[600px] flex flex-col lg:flex-row gap-8">
            {/* Facility List — full width when offline (no map) */}
            <div className={`w-full ${isOffline ? '' : 'lg:w-1/3 xl:w-1/3'} overflow-y-auto space-y-4 pr-2 pb-4`}>
              {filteredFacilities.length === 0 ? (
                <div className="bg-card p-10 rounded-3xl border border-border text-center shadow-sm">
                  <div className="bg-muted inline-block p-4 rounded-full mb-4">
                    <Building2 className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm font-semibold">{t('find_care.no_results')}</p>
                </div>
              ) : (
                filteredFacilities.map((facility) => (
                  <div 
                    key={facility.id} 
                    onClick={() => setSelectedFacilityId(facility.id)}
                    className={`bg-card p-6 rounded-3xl border cursor-pointer ${facility.type.toUpperCase() === recommendedLevel || selectedFacilityId === facility.id ? 'border-primary/50 shadow-soft ring-2 ring-primary/20' : 'border-border'} hover:border-primary/50 hover:shadow-soft transition-all duration-300`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-bold text-foreground text-lg leading-tight">{facility.name}</h3>
                      {facility.type.toUpperCase() === recommendedLevel && (
                        <span className="bg-primary text-white text-[10px] font-bold px-2 py-1 rounded-md shrink-0">{t('find_care.recommended_badge')}</span>
                      )}
                    </div>
                    
                    <p className="text-[11px] text-muted-foreground uppercase tracking-widest font-bold mb-3">{facility.type}</p>
                    
                    <div className="space-y-2 mb-4">
                      <p className="text-sm text-foreground flex items-start gap-2 font-medium">
                        <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                        <span>{facility.address}{facility.city ? `, ${facility.city}` : ''}</span>
                      </p>
                      {facility.opening_hours && (
                        <p className="text-sm text-foreground flex items-center gap-2 font-medium">
                          <Clock className="h-4 w-4 text-primary" /> {facility.opening_hours}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex flex-wrap items-center justify-between w-full gap-3 pt-4 border-t border-border">
                      <div className="flex gap-2">
                        {facility.distance != null && (
                          <span className="text-xs font-bold text-card-foreground bg-muted border border-border px-3 py-1.5 rounded-xl">
                            {facility.distance} km
                          </span>
                        )}
                        {facility.has_emergency && (
                          <span className="text-[11px] font-bold text-destructive bg-destructive/10 px-2.5 py-1.5 rounded-xl border border-destructive/20 flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5" /> ER
                          </span>
                        )}
                        {facility.has_requested_specialty && currentSpecialty && (
                          <span className="text-[11px] font-bold text-primary bg-primary/10 px-2.5 py-1.5 rounded-xl border border-primary/20 flex items-center gap-1">
                            <HeartPulse className="h-3.5 w-3.5" /> {currentSpecialty} ✓
                          </span>
                        )}
                      </div>
                      <a 
                        href={`https://www.google.com/maps/dir/?api=1&destination=${facility.latitude},${facility.longitude}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 bg-secondary text-white font-bold py-2.5 px-4 rounded-xl hover:bg-secondary/90 transition-colors shadow-sm text-xs flex-1 text-center"
                      >
                        <Navigation className="h-4 w-4" /> {t('find_care.directions')}
                      </a>
                      {facility.phone && (
                        <a 
                          href={`tel:${facility.phone}`}
                          className="flex items-center justify-center gap-1.5 bg-card text-foreground border-2 border-border font-bold py-2.5 px-4 rounded-xl hover:border-primary hover:text-primary transition-colors text-xs flex-1 text-center"
                        >
                          <Phone className="h-4 w-4" /> {t('find_care.call')}
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Map — hidden when offline since tiles can't load */}
            {isOffline ? (
              <div className="hidden lg:flex w-full lg:w-1/3 h-[300px] lg:h-[calc(100vh-140px)] sticky top-24 rounded-3xl border border-border shadow-sm z-10 bg-card items-center justify-center flex-col gap-4 p-8">
                <div className="bg-amber-500/10 p-5 rounded-full">
                  <WifiOff className="h-10 w-10 text-amber-500" />
                </div>
                <p className="text-muted-foreground text-sm font-bold text-center">Map unavailable offline</p>
                <p className="text-muted-foreground text-xs font-medium text-center max-w-[200px]">Distances are calculated via GPS. The map will reload when you're back online.</p>
              </div>
            ) : (
              <div className="w-full lg:w-2/3 xl:w-2/3 h-[500px] lg:h-[calc(100vh-140px)] sticky top-24 rounded-3xl overflow-hidden border border-border shadow-sm z-10">
                <MapContainer center={defaultCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
                  <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapUpdater facilities={filteredFacilities} userLocation={userLocation} selectedFacilityId={selectedFacilityId} />
                  
                  {userLocation && (
                    <Marker position={userLocation} icon={userIcon}>
                      <Popup><strong>📍 You are here</strong></Popup>
                    </Marker>
                  )}

                  {filteredFacilities.map(facility => {
                    if (!facility.latitude || !facility.longitude) return null;
                    const isVerified = facility.source === 'arogyamitra';
                    
                    return (
                      <Marker 
                        key={facility.id} 
                        position={[facility.latitude, facility.longitude]}
                        icon={selectedFacilityId === facility.id ? selectedIcon : (isVerified ? verifiedIcon : externalIcon)}
                        zIndexOffset={selectedFacilityId === facility.id ? 1000 : 0}
                      >
                        <Popup>
                          <div className="p-2 min-w-[220px]">
                            <strong className="text-base leading-tight block text-foreground font-bold mb-1">{facility.name}</strong>
                            <p className="text-xs text-primary uppercase font-bold mb-3 tracking-widest">{facility.type}</p>
                            <p className="text-sm text-foreground font-medium mb-1">{facility.address}</p>
                            <a 
                              href={`https://www.google.com/maps/dir/?api=1&destination=${facility.latitude},${facility.longitude}`}
                              target="_blank" rel="noopener noreferrer"
                              className="mt-4 text-sm block text-center bg-primary text-primary-foreground font-bold py-2.5 rounded-full transition-all hover:bg-brand-hover"
                            >
                              Get Directions
                            </a>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MapContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default FindCare;
