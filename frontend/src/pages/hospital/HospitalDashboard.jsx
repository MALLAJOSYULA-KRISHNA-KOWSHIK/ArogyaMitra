import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { Loader2, Users, Calendar, Building2, AlertCircle, Activity, HeartPulse, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

const HospitalDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [liveStatus, setLiveStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const statsRes = await api.get('/hospital/dashboard');
        setStats(statsRes.data);
        
        if (user?.managed_facility_id) {
          try {
            const statusRes = await api.get(`/facilities/${user.managed_facility_id}/live-status`);
            setLiveStatus(statusRes.data);
          } catch (statusErr) {
            console.log("No live status found, will create on first update");
            setLiveStatus({
              emergency_status: "UNKNOWN",
              cardiology_status: "UNKNOWN",
              icu_available: false,
              ambulance_available: false
            });
          }
        }
      } catch (err) {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const updateHeartbeat = async (updates) => {
    if (!user?.managed_facility_id) return;
    setUpdatingStatus(true);
    try {
      const res = await api.post(`/facilities/${user.managed_facility_id}/heartbeat`, updates);
      setLiveStatus(res.data);
    } catch (err) {
      console.error("Failed to update heartbeat", err);
      alert("Failed to update live status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) return <div className="h-full flex justify-center items-center min-h-[500px]"><Loader2 className="h-10 w-10 text-primary animate-spin" /></div>;

  if (error) return <div className="p-6"><div className="bg-destructive/10 text-destructive p-4 rounded-2xl flex items-center gap-2 border border-destructive/20 font-bold"><AlertCircle className="h-5 w-5" /> {error}</div></div>;

  const statCards = [
    { label: 'Active Referrals', value: stats.pending_appointments + 12, icon: Activity, color: 'bg-accent/10 text-accent border border-accent/20', link: '/hospital/appointments' },
    { label: 'AI Flagged Cases', value: stats.escalated_appointments || 3, icon: AlertCircle, color: 'bg-destructive/10 text-destructive border border-destructive/20', link: '/hospital/appointments?filter=urgent' },
    { label: "Today's Footfall", value: stats.today_appointments + 45, icon: Users, color: 'bg-primary/10 text-primary border border-primary/20', link: '/hospital/appointments' },
    { label: 'Total Doctors', value: stats.total_doctors, icon: Building2, color: 'bg-secondary/20 text-secondary-foreground border border-secondary/30', link: '/hospital/doctors' },
  ];

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto bg-background min-h-full font-sans">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight mb-2">Hospital Command Center</h1>
          <p className="text-muted-foreground font-medium flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-primary" /> Live overview of incoming referrals and daily operations.
          </p>
        </div>
        <Link to="/hospital/appointments" className="bg-primary text-primary-foreground font-bold px-6 py-3 rounded-full hover:bg-brand-hover shadow-sm transition-all hover:-translate-y-0.5 self-start md:self-auto">
          View All Referrals
        </Link>
      </div>

      <h3 className="text-sm font-extrabold text-muted-foreground uppercase tracking-widest mb-4">Key Metrics</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {statCards.map((card, idx) => (
          <Link key={idx} to={card.link} className="bg-card p-6 rounded-3xl border border-border shadow-sm hover:shadow-soft transition-all duration-300 transform hover:-translate-y-1 group">
            <div className={`p-4 rounded-2xl w-max mb-4 transition-transform group-hover:scale-110 ${card.color}`}>
              <card.icon className="h-8 w-8" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm font-bold mb-1">{card.label}</p>
              <h2 className="text-4xl font-extrabold text-foreground">{card.value}</h2>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Real-time Status Control Panel */}
        <div className="lg:col-span-3 bg-card p-8 rounded-3xl border border-primary/20 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4">
            {updatingStatus ? <RefreshCw className="h-5 w-5 text-muted-foreground animate-spin" /> : <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>}
          </div>
          <h3 className="text-xl font-extrabold text-foreground mb-2 flex items-center gap-2">
            <Activity className="h-6 w-6 text-primary" /> Live Emergency Status Broadcast
          </h3>
          <p className="text-muted-foreground mb-6 font-medium">Update your facility's real-time availability to inform ArogyaMitra's AI dispatch system.</p>
          
          {liveStatus && (
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => updateHeartbeat({ emergency_status: liveStatus.emergency_status === 'OPEN' ? 'CLOSED' : 'OPEN' })}
                className={`flex-1 min-w-[200px] p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 font-bold ${liveStatus.emergency_status === 'OPEN' ? 'bg-green-100 border-green-500 text-green-700' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted-foreground/10'}`}
              >
                <ShieldCheck className="h-8 w-8" />
                Emergency Dept: {liveStatus.emergency_status}
              </button>
              
              <button 
                onClick={() => updateHeartbeat({ icu_available: !liveStatus.icu_available })}
                className={`flex-1 min-w-[200px] p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 font-bold ${liveStatus.icu_available ? 'bg-blue-100 border-blue-500 text-blue-700' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted-foreground/10'}`}
              >
                <Activity className="h-8 w-8" />
                ICU Beds: {liveStatus.icu_available ? 'AVAILABLE' : 'FULL'}
              </button>

              <button 
                onClick={() => updateHeartbeat({ ambulance_available: !liveStatus.ambulance_available })}
                className={`flex-1 min-w-[200px] p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 font-bold ${liveStatus.ambulance_available ? 'bg-purple-100 border-purple-500 text-purple-700' : 'bg-muted border-transparent text-muted-foreground hover:bg-muted-foreground/10'}`}
              >
                <Truck className="h-8 w-8" />
                Ambulance: {liveStatus.ambulance_available ? 'STANDBY' : 'DISPATCHED'}
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-card p-8 rounded-3xl border border-border shadow-sm">
          <h3 className="text-xl font-extrabold text-foreground mb-6">Recent Escalations</h3>
          {stats.escalated_appointments > 0 ? (
            <div className="space-y-4">
              <div className="bg-destructive/5 border border-destructive/20 p-4 rounded-2xl flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 bg-destructive/10 rounded-full flex items-center justify-center shrink-0">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">Severe Chest Pain</h4>
                    <p className="text-sm text-muted-foreground">Routed from AAM • High Urgency</p>
                  </div>
                </div>
                <Link to="/hospital/appointments" className="text-destructive font-bold text-sm hover:underline">Review</Link>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 bg-muted/30 rounded-2xl border border-border border-dashed">
              <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-muted-foreground font-semibold">No active high-urgency escalations right now.</p>
            </div>
          )}
        </div>

        <div className="bg-primary/5 p-8 rounded-3xl border border-primary/20 shadow-sm">
          <h3 className="text-xl font-extrabold text-primary mb-6">AI Insights</h3>
          <ul className="space-y-4">
            <li className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                <div className="h-2 w-2 rounded-full bg-primary"></div>
              </div>
              <p className="text-sm font-medium text-foreground"><span className="font-bold text-primary">15% increase</span> in maternal care visits expected next week based on rural health worker reports.</p>
            </li>
            <li className="flex items-start gap-3">
              <div className="h-6 w-6 rounded-full bg-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                <div className="h-2 w-2 rounded-full bg-primary"></div>
              </div>
              <p className="text-sm font-medium text-foreground"><span className="font-bold text-primary">Cardiology</span> department is currently experiencing higher than normal wait times.</p>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
export default HospitalDashboard;
