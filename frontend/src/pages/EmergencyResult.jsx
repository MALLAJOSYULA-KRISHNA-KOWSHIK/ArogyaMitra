import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Loader2, PhoneCall, Navigation, AlertTriangle, Clock, MapPin, ShieldCheck, UserPlus, Info } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useUserLocation } from '../context/LocationContext';

// Fix leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const EmergencyResult = () => {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locationError, setLocationError] = useState('');
  const [userLoc, setUserLoc] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const { location: ctxLocation, loading: locLoading, error: locError, locationReady } = useUserLocation();

  useEffect(() => {
    if (locLoading) return;
    
    if (locError || !ctxLocation || !locationReady) {
      setLocationError("ArogyaMitra needs your location to find nearby healthcare facilities.");
      setLoading(false);
      return;
    }

    const fetchEmergency = async () => {
      const { latitude, longitude } = ctxLocation;
      setUserLoc({ lat: latitude, lng: longitude });
      
      try {
        const params = { latitude, longitude, radius_km: 10 };
        const requestedSpecialty = location.state?.specialty;
        if (requestedSpecialty && requestedSpecialty !== 'Emergency Medicine') {
          params.specialty = requestedSpecialty;
        }
        const res = await api.get('/api/v1/emergency-discovery/nearby', { params });
        setFacilities(res.data);
      } catch (err) {
        console.error("Failed to fetch emergency facilities", err);
        setLocationError("Failed to fetch nearby facilities.");
      } finally {
        setLoading(false);
      }
    };
    
    fetchEmergency();
  }, [ctxLocation, locLoading, locationReady, locError]);

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return "Unknown";
    const diff = new Date() - new Date(timestamp + "Z");
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    return `${Math.floor(minutes / 60)}h ago`;
  };

  const isLive = (timestamp) => {
    if (!timestamp) return false;
    const diff = new Date() - new Date(timestamp + "Z");
    return diff < 10 * 60000; // < 10 minutes is LIVE
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <div className="bg-destructive/10 p-6 rounded-full mb-6 animate-pulse">
          <AlertTriangle className="h-16 w-16 text-destructive" />
        </div>
        <h2 className="text-2xl font-extrabold text-foreground mb-2">Analyzing Symptoms...</h2>
        <p className="text-muted-foreground font-medium flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-destructive" />
          Finding nearest equipped emergency facilities {location.state?.specialty && location.state.specialty !== 'Emergency Medicine' ? `with ${location.state.specialty}` : ''}
        </p>
      </div>
    );
  }

  if (locationError) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-2xl mx-auto bg-card p-8 rounded-3xl border border-destructive/20 shadow-sm text-center">
          <MapPin className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-extrabold text-foreground mb-4">Location Required</h2>
          <p className="text-muted-foreground mb-6 font-medium">{locationError}</p>
          <button onClick={() => window.location.reload()} className="bg-primary text-primary-foreground font-bold px-8 py-4 rounded-2xl hover:bg-brand-hover shadow-sm transition">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const recommended = facilities.length > 0 ? facilities[0] : null;
  const others = facilities.length > 1 ? facilities.slice(1) : [];

  return (
    <div className="min-h-screen bg-background pb-12 font-sans">
      {/* Top Urgent Banner */}
      <div className="bg-destructive text-destructive-foreground p-6 sm:p-8 flex flex-col items-center text-center shadow-lg relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative z-10 flex flex-col items-center">
          <div className="bg-white/20 p-3 rounded-full mb-4 animate-pulse">
            <AlertTriangle className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mb-3 tracking-tight">EMERGENCY ASSISTANCE</h1>
          <p className="font-bold text-destructive-foreground/90 max-w-2xl text-sm sm:text-base">
            Severe symptoms may require immediate medical attention. We found emergency facilities within 10 km {location.state?.specialty && location.state.specialty !== 'Emergency Medicine' ? `equipped with ${location.state.specialty} specialists` : ''}. Please seek emergency medical care now.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 relative z-20 space-y-6">
        
        {/* Recommended Card */}
        {recommended ? (
          <div className="bg-card rounded-3xl border-4 border-destructive/20 shadow-xl overflow-hidden">
            <div className="bg-destructive/10 px-6 py-3 border-b border-destructive/20 flex items-center justify-between">
              <span className="font-black text-destructive uppercase tracking-widest text-sm flex items-center gap-2">
                🥇 AI Recommended
              </span>
              {recommended.live_status && isLive(recommended.live_status.last_updated) && (
                <span className="bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
                  <span className="h-2 w-2 bg-white rounded-full"></span> LIVE
                </span>
              )}
            </div>
            
            <div className="p-6 sm:p-8">
              <div className="flex flex-col md:flex-row justify-between gap-6 mb-8">
                <div>
                  <h2 className="text-3xl font-black text-foreground mb-2">{recommended.name}</h2>
                  <p className="text-muted-foreground font-bold flex items-center gap-2 mb-4">
                    <Navigation className="h-5 w-5 text-primary" /> {recommended.distance} km away • {recommended.address}
                  </p>
                  
                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-3 mt-4">
                    {recommended.live_status ? (
                      <>
                        <div className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${recommended.live_status.emergency_status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-destructive/10 text-destructive'}`}>
                          {recommended.live_status.emergency_status === 'OPEN' ? <ShieldCheck className="h-4 w-4"/> : <AlertTriangle className="h-4 w-4"/>} 
                          Emergency {recommended.live_status.emergency_status}
                        </div>
                        {recommended.live_status.icu_available && (
                          <div className="px-4 py-2 rounded-xl text-sm font-bold bg-blue-100 text-blue-700">ICU Available</div>
                        )}
                        {recommended.live_status.ambulance_available && (
                          <div className="px-4 py-2 rounded-xl text-sm font-bold bg-purple-100 text-purple-700">Ambulance Available</div>
                        )}
                      </>
                    ) : (
                      <div className="px-4 py-2 rounded-xl text-sm font-bold bg-muted text-muted-foreground flex items-center gap-2">
                        <Info className="h-4 w-4"/> Availability Unknown
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Doctors Section */}
                {recommended.doctors_on_duty && recommended.doctors_on_duty.length > 0 && (
                  <div className="bg-primary/5 border border-primary/20 p-5 rounded-2xl min-w-[250px]">
                    <h3 className="text-xs font-black text-primary uppercase tracking-widest mb-3 flex items-center gap-2">
                      <UserPlus className="h-4 w-4" /> Doctors On Duty
                    </h3>
                    <div className="space-y-3">
                      {recommended.doctors_on_duty.map((doc, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-background p-3 rounded-xl border border-border shadow-sm">
                          <div>
                            <p className="font-extrabold text-sm">{doc.name}</p>
                            <p className="text-xs text-muted-foreground font-bold">{doc.specialization}</p>
                          </div>
                          <span className="h-2.5 w-2.5 bg-green-500 rounded-full shadow-[0_0_8px_rgba(34,197,94,0.6)]"></span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border">
                <a href={`tel:${recommended.phone || '112'}`} className="flex-1 bg-destructive text-destructive-foreground font-black py-4 rounded-2xl hover:bg-destructive/90 transition shadow-sm flex items-center justify-center gap-3 text-lg">
                  <PhoneCall className="h-6 w-6" /> CALL EMERGENCY
                </a>
                <a href={`https://maps.google.com/?q=${recommended.latitude},${recommended.longitude}`} target="_blank" rel="noreferrer" className="flex-1 bg-primary text-primary-foreground font-black py-4 rounded-2xl hover:bg-brand-hover transition shadow-sm flex items-center justify-center gap-3 text-lg">
                  <Navigation className="h-6 w-6" /> NAVIGATE
                </a>
              </div>
              
              {recommended.live_status && (
                <p className="text-center text-xs font-bold text-muted-foreground mt-4 flex items-center justify-center gap-1.5">
                  <Clock className="h-3 w-3" /> Updated {formatTimeAgo(recommended.live_status.last_updated)} • Data verified by facility
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-card p-8 rounded-3xl border border-border text-center">
            <p className="text-muted-foreground font-bold">No emergency facilities found within 10 km.</p>
          </div>
        )}

        {/* Map View */}
        {userLoc && (
          <div className="bg-card rounded-3xl border border-border shadow-sm overflow-hidden h-[400px] z-10 relative">
            <MapContainer center={[userLoc.lat, userLoc.lng]} zoom={12} style={{ height: '100%', width: '100%' }}>
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <Circle center={[userLoc.lat, userLoc.lng]} radius={10000} pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.1 }} />
              <Marker position={[userLoc.lat, userLoc.lng]}>
                <Popup><strong>You are here</strong></Popup>
              </Marker>
              {facilities.map((fac, idx) => (
                <Marker key={fac.id} position={[fac.latitude, fac.longitude]} icon={idx === 0 ? redIcon : new L.Icon.Default()}>
                  <Popup>
                    <strong>{fac.name}</strong><br/>
                    {fac.distance} km away<br/>
                    {idx === 0 && <span className="text-red-600 font-bold">★ Recommended</span>}
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}

        {/* Other Facilities */}
        {others.length > 0 && (
          <div>
            <h3 className="text-lg font-extrabold text-foreground mb-4 pl-2">Other Nearby Facilities</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {others.map(fac => (
                <div key={fac.id} className="bg-card p-5 rounded-2xl border border-border shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-extrabold text-foreground pr-4 leading-tight">{fac.name}</h4>
                      <span className="text-sm font-black text-primary bg-primary/10 px-2 py-1 rounded-lg shrink-0">{fac.distance} km</span>
                    </div>
                    {fac.live_status ? (
                      <div className="flex items-center gap-2 mt-3">
                         <span className={`h-2.5 w-2.5 rounded-full ${fac.live_status.emergency_status === 'OPEN' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                         <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                           Emergency {fac.live_status.emergency_status}
                         </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mt-3">
                         <span className="h-2.5 w-2.5 rounded-full bg-yellow-500"></span>
                         <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Status Unknown</span>
                      </div>
                    )}
                  </div>
                  <a href={`https://maps.google.com/?q=${fac.latitude},${fac.longitude}`} target="_blank" rel="noreferrer" className="mt-4 w-full bg-muted text-foreground font-bold py-2.5 rounded-xl text-center text-sm hover:bg-muted-foreground/10 transition">
                    Navigate
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyResult;
