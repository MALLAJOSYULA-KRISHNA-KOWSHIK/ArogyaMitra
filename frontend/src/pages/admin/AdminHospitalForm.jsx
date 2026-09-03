import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, CheckCircle2, AlertCircle, Building2, Key, Search, Navigation, MapPin } from 'lucide-react';
import api from '../../api/axios';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet's default icon path issues in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle map interactions
const MapController = ({ position, setPosition }) => {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo(position, map.getZoom() > 14 ? map.getZoom() : 15);
    }
  }, [position, map]);

  useMapEvents({
    click(e) {
      setPosition([e.latlng.lat, e.latlng.lng]);
    },
  });

  return position ? (
    <Marker 
      position={position}
      draggable={true}
      eventHandlers={{
        dragend: (e) => {
          const marker = e.target;
          const pos = marker.getLatLng();
          setPosition([pos.lat, pos.lng]);
        },
      }}
    >
      <Popup>Hospital Location (Drag to adjust)</Popup>
    </Marker>
  ) : null;
};

const AdminHospitalForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEdit);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Location Picker State
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [locError, setLocError] = useState('');

  const [form, setForm] = useState({
    name: '',
    type: 'Hospital',
    address: '',
    city: '',
    district: '',
    state: '',
    pin_code: '',
    latitude: '',
    longitude: '',
    phone: '',
    email: '',
    is_24_7: false,
    has_emergency: false,
    opening_hours: '',
    // Login credentials (only for create)
    login_phone: '',
    login_password: '',
    login_full_name: '',
  });

  useEffect(() => {
    if (isEdit) {
      fetchHospital();
    }
  }, [id]);

  const fetchHospital = async () => {
    try {
      const res = await api.get(`/admin/hospitals/${id}`);
      const h = res.data;
      setForm({
        name: h.name || '',
        type: h.type || 'Hospital',
        address: h.address || '',
        city: h.city || '',
        district: h.district || '',
        state: h.state || '',
        pin_code: '',
        latitude: h.latitude?.toString() || '',
        longitude: h.longitude?.toString() || '',
        phone: h.phone || '',
        email: h.email || '',
        is_24_7: h.is_24_7 || false,
        has_emergency: h.has_emergency || false,
        opening_hours: h.opening_hours || '',
        login_phone: h.admin_phone || '',
        login_password: '',
        login_full_name: h.admin_name || '',
      });
    } catch (err) {
      setError('Failed to load hospital details.');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const setLocation = (latLng, address = null) => {
    setForm(prev => ({
      ...prev,
      latitude: latLng[0].toString(),
      longitude: latLng[1].toString(),
      ...(address && { address: address })
    }));
    setLocError('');
  };

  const handleSearchLocation = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setLocError('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&addressdetails=1&limit=1`);
      const data = await res.json();
      
      if (data && data.length > 0) {
        const item = data[0];
        const lat = parseFloat(item.lat);
        const lon = parseFloat(item.lon);
        
        let newAddress = form.address;
        if (item.address) {
           const parts = [];
           if (item.address.road) parts.push(item.address.road);
           if (item.address.suburb) parts.push(item.address.suburb);
           if (item.address.neighbourhood) parts.push(item.address.neighbourhood);
           if (parts.length > 0) {
              newAddress = parts.join(', ');
           }
        }
        
        setLocation([lat, lon], newAddress || undefined);
        
        // Auto-fill other fields if empty
        setForm(prev => ({
           ...prev,
           city: prev.city || item.address?.city || item.address?.town || item.address?.village || '',
           district: prev.district || item.address?.county || item.address?.state_district || '',
           state: prev.state || item.address?.state || ''
        }));
      } else {
        setLocError('Location not found. Please search for a nearby landmark or select the location on the map.');
      }
    } catch (err) {
      setLocError('Location search failed. Please select the location manually on the map.');
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    setSearching(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation([pos.coords.latitude, pos.coords.longitude]);
        setSearching(false);
      },
      (err) => {
        setLocError('Unable to get your location. Please select it on the map.');
        setSearching(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    // Form Validation for Location
    if (!form.latitude || !form.longitude) {
      setError('Please select the hospital location on the map before saving.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const lat = parseFloat(form.latitude);
    const lng = parseFloat(form.longitude);
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Invalid coordinates selected. Please select a valid location on the map.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setLoading(true);

    try {
      if (isEdit) {
        // Update hospital
        const updateData = {
          name: form.name,
          type: form.type,
          address: form.address,
          city: form.city || null,
          district: form.district || null,
          state: form.state || null,
          latitude: lat,
          longitude: lng,
          phone: form.phone || null,
          email: form.email || null,
          is_24_7: form.is_24_7,
          has_emergency: form.has_emergency,
          opening_hours: form.opening_hours || null,
        };
        await api.put(`/admin/hospitals/${id}`, updateData);
        setSuccess('Hospital updated successfully!');
        setTimeout(() => navigate('/admin/hospitals'), 1500);
      } else {
        // Create hospital
        if (!form.login_phone || !form.login_password) {
          setError('Hospital login phone and password are required.');
          setLoading(false);
          return;
        }
        const createData = {
          name: form.name,
          type: form.type,
          address: form.address,
          city: form.city || null,
          district: form.district || null,
          state: form.state || null,
          pin_code: form.pin_code || null,
          latitude: lat,
          longitude: lng,
          phone: form.phone || null,
          email: form.email || null,
          is_24_7: form.is_24_7,
          has_emergency: form.has_emergency,
          opening_hours: form.opening_hours || null,
          login: {
            phone_number: form.login_phone,
            password: form.login_password,
            full_name: form.login_full_name || 'Hospital Admin',
          },
        };
        await api.post('/admin/hospitals', createData);
        setSuccess('Hospital created successfully! The hospital can now login with the provided credentials.');
        setTimeout(() => navigate('/admin/hospitals'), 2000);
      }
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || `Failed to ${isEdit ? 'update' : 'create'} hospital.`);
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[50vh]">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  const facilityTypes = ['Hospital', 'Primary Health Centre', 'Community Health Centre', 'Clinic', 'Specialist', 'AAM'];
  
  // Default to central India if no location is selected
  const defaultMapCenter = [20.5937, 78.9629];
  const currentPos = (form.latitude && form.longitude) ? [parseFloat(form.latitude), parseFloat(form.longitude)] : null;

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/admin/hospitals')}
        className="flex items-center gap-2 text-slate-400 hover:text-white text-sm font-semibold mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Hospitals
      </button>

      <h1 className="text-2xl font-bold text-white tracking-tight mb-2">
        {isEdit ? 'Edit Hospital' : 'Add New Hospital'}
      </h1>
      <p className="text-slate-500 text-sm font-medium mb-8">
        {isEdit ? 'Update hospital details and administrative information.' : 'Register a new healthcare facility with login credentials.'}
      </p>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-400 text-sm font-semibold">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-sm font-semibold">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Hospital Details Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Building2 className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold text-white">Hospital Details</h2>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Hospital Name *</label>
                <input
                  type="text" name="name" id="hospital-name" required
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="District General Hospital"
                  value={form.name} onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Facility Type *</label>
                <select
                  name="type" id="hospital-type" required
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition"
                  value={form.type} onChange={handleChange}
                >
                  {facilityTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Interactive Location Picker */}
            <div className="pt-4 pb-2 border-t border-slate-800 mt-6">
              <label className="block text-sm font-bold text-slate-200 mb-3">Hospital Location *</label>
              
              <div className="flex flex-col gap-4 mb-4">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Search hospital or landmark..."
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSearchLocation())}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchLocation}
                    disabled={searching}
                    className="px-6 py-3 bg-slate-800 text-amber-500 font-bold text-sm rounded-xl border border-slate-700 hover:bg-slate-750 transition-all disabled:opacity-50"
                  >
                    {searching ? <Loader2 className="h-4 w-4 animate-spin mx-2" /> : 'Search'}
                  </button>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={searching}
                    className="px-4 py-3 bg-amber-500/10 text-amber-500 font-bold text-sm rounded-xl border border-amber-500/20 hover:bg-amber-500/20 transition-all flex items-center gap-2 whitespace-nowrap"
                    title="Use My Current Location"
                  >
                    <Navigation className="h-4 w-4" />
                    <span className="hidden sm:inline">Use Current Location</span>
                  </button>
                </div>
                
                {locError && (
                  <p className="text-red-400 text-xs font-semibold">{locError}</p>
                )}
                {currentPos && !locError && (
                  <p className="text-emerald-400 text-xs font-semibold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Location selected 
                    <span className="text-slate-500 font-normal ml-2">
                      ({currentPos[0].toFixed(5)}, {currentPos[1].toFixed(5)})
                    </span>
                  </p>
                )}
              </div>

              {/* Map UI */}
              <div className="h-[300px] w-full rounded-xl overflow-hidden border border-slate-700 shadow-inner z-10 relative bg-slate-800">
                <MapContainer 
                  center={currentPos || defaultMapCenter} 
                  zoom={currentPos ? 15 : 4} 
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapController position={currentPos} setPosition={(pos) => setLocation(pos)} />
                </MapContainer>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-semibold text-slate-300 mb-2">Address *</label>
              <input
                type="text" name="address" id="hospital-address" required
                className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                placeholder="Main Road, Near Bus Stand"
                value={form.address} onChange={handleChange}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">City</label>
                <input
                  type="text" name="city" id="hospital-city"
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="Vizianagaram" value={form.city} onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">District</label>
                <input
                  type="text" name="district" id="hospital-district"
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="Vizianagaram" value={form.district} onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">State</label>
                <input
                  type="text" name="state" id="hospital-state"
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="Andhra Pradesh" value={form.state} onChange={handleChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Phone</label>
                <input
                  type="tel" name="phone" id="hospital-phone"
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="+91 9876543210" value={form.phone} onChange={handleChange}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Email</label>
                <input
                  type="email" name="email" id="hospital-email"
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="admin@hospital.com" value={form.email} onChange={handleChange}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">Opening Hours</label>
              <input
                type="text" name="opening_hours" id="hospital-hours"
                className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                placeholder="09:00 AM - 05:00 PM" value={form.opening_hours} onChange={handleChange}
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox" name="is_24_7" id="hospital-247"
                  checked={form.is_24_7} onChange={handleChange}
                  className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-amber-500 focus:ring-amber-500 accent-amber-500"
                />
                <span className="text-sm font-semibold text-slate-300">24/7 Operations</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox" name="has_emergency" id="hospital-emergency"
                  checked={form.has_emergency} onChange={handleChange}
                  className="w-5 h-5 rounded bg-slate-800 border-slate-600 text-amber-500 focus:ring-amber-500 accent-amber-500"
                />
                <span className="text-sm font-semibold text-slate-300">Has Emergency Services</span>
              </label>
            </div>
          </div>
        </div>

        {/* Login Credentials Section (only for create) */}
        {!isEdit && (
          <div className="bg-slate-900 border border-amber-500/20 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2">
              <Key className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-white">Hospital Login Credentials</h2>
            </div>
            <p className="text-slate-500 text-sm mb-5">These credentials will be used by the hospital staff to access the Hospital Portal.</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">Admin Name *</label>
                <input
                  type="text" name="login_full_name" id="hospital-admin-name" required
                  className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                  placeholder="Hospital Administrator" value={form.login_full_name} onChange={handleChange}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Login Phone Number *</label>
                  <input
                    type="tel" name="login_phone" id="hospital-login-phone" required
                    className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                    placeholder="9876543210" value={form.login_phone} onChange={handleChange}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">Login Password *</label>
                  <input
                    type="password" name="login_password" id="hospital-login-password" required
                    className="w-full px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none transition placeholder-slate-500"
                    placeholder="••••••••" value={form.login_password} onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit mode: show current admin info */}
        {isEdit && form.login_phone && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Key className="h-5 w-5 text-slate-500" />
              <h2 className="text-lg font-bold text-white">Hospital Login Info</h2>
            </div>
            <div className="flex flex-wrap gap-6 text-sm text-slate-400">
              <span>Admin: <strong className="text-white">{form.login_full_name || 'N/A'}</strong></span>
              <span>Phone: <strong className="text-white">{form.login_phone}</strong></span>
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/hospitals')}
            className="px-6 py-3 bg-slate-800 text-slate-300 font-semibold text-sm rounded-xl border border-slate-700 hover:bg-slate-750 hover:text-white transition-all"
          >
            Cancel
          </button>
          <button
            type="submit"
            id="hospital-form-submit"
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-amber-500 text-slate-950 font-bold text-sm rounded-xl hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {isEdit ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              isEdit ? 'Update Hospital' : 'Create Hospital'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminHospitalForm;
