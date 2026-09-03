import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

const LocationContext = createContext();

const CACHE_KEY = 'arogyamitra_user_location';
const LOCATION_CACHE_MAX_AGE = 20 * 60 * 1000; // 20 minutes

export const LocationProvider = ({ children }) => {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [locationReady, setLocationReady] = useState(false);
  const requestInProgress = useRef(false);

  // Initial check on mount
  useEffect(() => {
    const cachedData = localStorage.getItem(CACHE_KEY);
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        const age = Date.now() - parsed.timestamp;
        
        if (age < LOCATION_CACHE_MAX_AGE && parsed.addressStr) {
          console.log('[LOCATION] Cached location found and valid. Age:', age, 'ms');
          setLocation(parsed);
          setLocationReady(true);
          return;
        } else {
          console.log('[LOCATION] Cached location expired.');
          localStorage.removeItem(CACHE_KEY);
        }
      } catch (err) {
        console.error('Failed to parse cached location', err);
        localStorage.removeItem(CACHE_KEY);
      }
    }
    
    // No valid cache, request it
    refreshLocation();
  }, []);

  const refreshLocation = () => {
    if (requestInProgress.current) return;
    
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    console.log('[LOCATION] Requesting browser location...');
    setLoading(true);
    setError(null);
    requestInProgress.current = true;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        let addressStr = null;
        // Only attempt reverse geocoding when online — Nominatim requires internet
        if (navigator.onLine) {
          try {
              const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
              const data = await res.json();
              if (data && data.address) {
                  const a = data.address;
                  const city = a.city || a.town || a.village || a.county || '';
                  const state = a.state || '';
                  if (city && state) addressStr = `${city}, ${state}`;
                  else if (city) addressStr = city;
                  else if (state) addressStr = state;
              }
          } catch (e) {
              console.error('Failed to reverse geocode', e);
          }
        } else {
          // Offline — try to reuse address from cache if available
          try {
            const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
            if (cached?.addressStr) addressStr = cached.addressStr;
          } catch (_) {}
          console.log('[LOCATION] Offline — skipping reverse geocode');
        }

        const newLocation = {
          latitude: lat,
          longitude: lng,
          accuracy: position.coords.accuracy,
          addressStr: addressStr,
          timestamp: Date.now()
        };
        
        console.log('[LOCATION] Location detected:', newLocation.latitude, newLocation.longitude, newLocation.addressStr);
        
        setLocation(newLocation);
        setLocationReady(true);
        setLoading(false);
        requestInProgress.current = false;
        
        localStorage.setItem(CACHE_KEY, JSON.stringify(newLocation));
      },
      (err) => {
        console.error('[LOCATION] Error:', err);
        setError("Location access denied or failed.");
        setLocation(null);
        setLocationReady(false);
        setLoading(false);
        requestInProgress.current = false;
        
        // Also remove cache on denied so we don't accidentally use old data?
        // Actually, if it's denied, and we have a cache, it might be better to keep it if it was fresh,
        // but we already cleared it if it was stale.
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  return (
    <LocationContext.Provider value={{ location, loading, error, locationReady, refreshLocation }}>
      {children}
    </LocationContext.Provider>
  );
};

export const useUserLocation = () => {
  return useContext(LocationContext);
};
