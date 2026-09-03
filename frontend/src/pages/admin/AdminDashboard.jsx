import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Activity, XCircle, Plus, Loader2 } from 'lucide-react';
import api from '../../api/axios';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setStats(res.data);
    } catch (err) {
      setError('Failed to load dashboard stats.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[50vh]">
        <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Hospitals',
      value: stats?.total_hospitals || 0,
      icon: Building2,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10',
      border: 'border-blue-500/20',
    },
    {
      label: 'Active',
      value: stats?.active_hospitals || 0,
      icon: Activity,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/20',
    },
    {
      label: 'Inactive',
      value: stats?.inactive_hospitals || 0,
      icon: XCircle,
      color: 'text-red-400',
      bg: 'bg-red-500/10',
      border: 'border-red-500/20',
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm font-medium mt-1">Manage hospitals and system overview</p>
        </div>
        <button
          id="admin-add-hospital-btn"
          onClick={() => navigate('/admin/hospitals/new')}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 text-slate-950 font-bold text-sm rounded-xl hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20"
        >
          <Plus className="h-4 w-4" />
          Add Hospital
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={`${card.bg} border ${card.border} rounded-2xl p-6 transition-all hover:scale-[1.02]`}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-slate-400 text-sm font-semibold">{card.label}</span>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => navigate('/admin/hospitals')}
            className="flex items-center gap-3 p-4 bg-slate-800 border border-slate-700 rounded-xl text-left hover:bg-slate-750 hover:border-slate-600 transition-all group"
          >
            <div className="bg-blue-500/10 p-2.5 rounded-lg">
              <Building2 className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">View All Hospitals</p>
              <p className="text-slate-500 text-xs mt-0.5">Browse and manage all facilities</p>
            </div>
          </button>
          <button
            onClick={() => navigate('/admin/hospitals/new')}
            className="flex items-center gap-3 p-4 bg-slate-800 border border-slate-700 rounded-xl text-left hover:bg-slate-750 hover:border-slate-600 transition-all group"
          >
            <div className="bg-amber-500/10 p-2.5 rounded-lg">
              <Plus className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Add New Hospital</p>
              <p className="text-slate-500 text-xs mt-0.5">Register a new healthcare facility</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
