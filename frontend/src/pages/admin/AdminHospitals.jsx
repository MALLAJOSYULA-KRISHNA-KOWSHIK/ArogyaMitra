import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Search, Plus, Edit3, Power, Loader2, MapPin, Phone, User } from 'lucide-react';
import api from '../../api/axios';

const AdminHospitals = () => {
  const [hospitals, setHospitals] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchHospitals();
  }, []);

  const fetchHospitals = async (search = '') => {
    setLoading(true);
    try {
      const params = search ? { search } : {};
      const res = await api.get('/admin/hospitals', { params });
      setHospitals(res.data);
    } catch (err) {
      setError('Failed to load hospitals.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchHospitals(searchQuery);
  };

  const handleDeactivate = async (hospital) => {
    if (!window.confirm(`Are you sure you want to deactivate "${hospital.name}"? It will no longer appear in search results.`)) return;

    setActionLoading(hospital.id);
    try {
      await api.delete(`/admin/hospitals/${hospital.id}`);
      fetchHospitals(searchQuery); // Refresh list
    } catch (err) {
      setError(`Failed to deactivate ${hospital.name}.`);
    } finally {
      setActionLoading('');
    }
  };

  const handleReactivate = async (hospital) => {
    setActionLoading(hospital.id);
    try {
      await api.put(`/admin/hospitals/${hospital.id}`, { is_active: true });
      fetchHospitals(searchQuery);
    } catch (err) {
      setError(`Failed to reactivate ${hospital.name}.`);
    } finally {
      setActionLoading('');
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Hospital Management</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">{hospitals.length} hospitals registered</p>
        </div>
        <button
          id="admin-add-hospital-top-btn"
          onClick={() => navigate('/admin/hospitals/new')}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 text-slate-950 font-bold text-sm rounded-xl hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20"
        >
          <Plus className="h-4 w-4" />
          Add Hospital
        </button>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            id="admin-hospital-search"
            className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-700 bg-slate-900 text-white text-sm font-medium focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition placeholder-slate-500"
            placeholder="Search by name, city, or type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </form>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Hospital List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
        </div>
      ) : hospitals.length === 0 ? (
        <div className="text-center py-20">
          <Building2 className="h-12 w-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 font-semibold">No hospitals found</p>
          <p className="text-slate-600 text-sm mt-1">
            {searchQuery ? 'Try a different search term' : 'Add your first hospital to get started'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {hospitals.map((hospital) => (
            <div
              key={hospital.id}
              className={`bg-slate-900 border rounded-2xl p-5 transition-all hover:border-slate-600 ${
                hospital.is_active ? 'border-slate-800' : 'border-red-500/20 opacity-75'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Hospital Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-white font-bold text-base truncate">{hospital.name}</h3>
                    {hospital.is_active ? (
                      <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 flex-shrink-0">
                        Active
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-red-500/10 text-red-400 rounded-full border border-red-500/20 flex-shrink-0">
                        Inactive
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5" /> {hospital.type}
                    </span>
                    {hospital.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {hospital.city}{hospital.state ? `, ${hospital.state}` : ''}
                      </span>
                    )}
                    {hospital.admin_phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" /> {hospital.admin_phone}
                      </span>
                    )}
                    {hospital.admin_name && (
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> {hospital.admin_name}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 mt-2">
                    {hospital.has_emergency && (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-red-500/10 text-red-400 rounded-full border border-red-500/20">Emergency</span>
                    )}
                    {hospital.is_24_7 && (
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-blue-500/10 text-blue-400 rounded-full border border-blue-500/20">24/7</span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => navigate(`/admin/hospitals/${hospital.id}/edit`)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 text-slate-300 font-semibold text-sm rounded-lg border border-slate-700 hover:bg-slate-750 hover:text-white hover:border-slate-600 transition-all"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  {hospital.is_active ? (
                    <button
                      onClick={() => handleDeactivate(hospital)}
                      disabled={actionLoading === hospital.id}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-red-500/10 text-red-400 font-semibold text-sm rounded-lg border border-red-500/20 hover:bg-red-500/20 transition-all disabled:opacity-50"
                    >
                      {actionLoading === hospital.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}
                      Deactivate
                    </button>
                  ) : (
                    <button
                      onClick={() => handleReactivate(hospital)}
                      disabled={actionLoading === hospital.id}
                      className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-500/10 text-emerald-400 font-semibold text-sm rounded-lg border border-emerald-500/20 hover:bg-emerald-500/20 transition-all disabled:opacity-50"
                    >
                      {actionLoading === hospital.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Power className="h-3.5 w-3.5" />}
                      Reactivate
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminHospitals;
