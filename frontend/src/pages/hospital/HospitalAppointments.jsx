import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import { Loader2, AlertCircle, CheckCircle2, Clock, Check, X, Download, Upload, RefreshCw, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const HospitalAppointments = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [declineModal, setDeclineModal] = useState({ show: false, id: '', reason: '' });
  
  // Upload modal state
  const [uploadModal, setUploadModal] = useState({ show: false, patientId: '', patientName: '', doctorId: '' });
  const [formData, setFormData] = useState({ title: '', record_type: 'Lab Report', record_date: '', notes: '', doctor_id: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Reappoint modal state
  const [reappointModal, setReappointModal] = useState({ show: false, appointmentId: '', patientName: '', doctorName: '' });
  const [reappointData, setReappointData] = useState({ reappointment_date: null, reappointment_time: '10:00', reappointment_note: 'Follow-up health checkup' });
  const [reappointing, setReappointing] = useState(false);

  const fetchAppointments = async () => {
    try {
      const [apptRes, docRes] = await Promise.all([
        api.get('/hospital/appointments'),
        api.get(`/facilities/${user.managed_facility_id}/doctors`)
      ]);
      setAppointments(apptRes.data);
      setDoctors(docRes.data);
    } catch (err) {
      setError('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleAccept = async (id) => {
    try {
      await api.put(`/appointments/${id}/accept`);
      setSuccess('Appointment accepted successfully!');
      await fetchAppointments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to accept');
    }
  };

  const handleComplete = async (id) => {
    try {
      await api.put(`/appointments/${id}/complete`);
      setSuccess('Appointment marked as completed!');
      await fetchAppointments();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to complete');
    }
  };

  const handleReappoint = async (e) => {
    e.preventDefault();
    if (!reappointData.reappointment_date) {
      setError('Please select a date for reappointment');
      return;
    }
    setReappointing(true);
    setError('');
    try {
      const dateStr = reappointData.reappointment_date instanceof Date
        ? (() => {
            const d = reappointData.reappointment_date;
            const offset = d.getTimezoneOffset();
            const local = new Date(d.getTime() - (offset * 60 * 1000));
            return local.toISOString().split('T')[0];
          })()
        : reappointData.reappointment_date;

      await api.post(`/appointments/${reappointModal.appointmentId}/reappoint`, {
        reappointment_date: dateStr,
        reappointment_time: reappointData.reappointment_time,
        reappointment_note: reappointData.reappointment_note,
      });
      setSuccess(`Reappointment scheduled for ${reappointModal.patientName}!`);
      setReappointModal({ show: false, appointmentId: '', patientName: '', doctorName: '' });
      setReappointData({ reappointment_date: null, reappointment_time: '10:00', reappointment_note: 'Follow-up health checkup' });
      await fetchAppointments();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create reappointment');
    } finally {
      setReappointing(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) { setError('Please select a file'); return; }
    setUploading(true); setError(''); setSuccess('');

    const data = new FormData();
    data.append('patient_id', uploadModal.patientId);
    data.append('doctor_id', formData.doctor_id);
    data.append('title', formData.title);
    data.append('record_type', formData.record_type);
    data.append('record_date', formData.record_date);
    data.append('notes', formData.notes);
    data.append('file', selectedFile);

    try {
      await api.post('/hospital/health-records', data, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSuccess(`Record uploaded for ${uploadModal.patientName}`);
      setUploadModal({ show: false, patientId: '', patientName: '' });
      setFormData({ title: '', record_type: 'Lab Report', record_date: '', notes: '', doctor_id: '' });
      setSelectedFile(null);
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDecline = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/appointments/${declineModal.id}/decline`, { decline_reason: declineModal.reason });
      setDeclineModal({ show: false, id: '', reason: '' });
      await fetchAppointments();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to decline');
    }
  };

  const statusColors = {
    PENDING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    CONFIRMED: 'bg-green-100 text-green-800 border-green-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
    COMPLETED: 'bg-blue-100 text-blue-800 border-blue-200',
    REJECTED: 'bg-red-100 text-red-800 border-red-200',
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    doc.text('Hospital Appointments', 14, 15);
    
    const tableColumn = ["Patient", "Phone", "Doctor", "Specialization", "Date", "Time", "Status"];
    const tableRows = [];

    appointments.forEach(appt => {
      const rowData = [
        appt.patient_name,
        appt.patient_phone,
        appt.doctor_name,
        appt.specialization,
        appt.preferred_date,
        appt.preferred_time,
        appt.status
      ];
      tableRows.push(rowData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [22, 163, 74] } // green-600
    });
    
    doc.save(`appointments_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  if (loading) return <div className="h-full flex justify-center items-center"><Loader2 className="h-8 w-8 text-green-600 animate-spin" /></div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-slate-900">Appointments</h1>
        <button 
          onClick={handleDownloadPDF} 
          className="bg-green-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-green-700 transition flex items-center gap-2 shadow-sm"
        >
          <Download className="h-4 w-4" /> Download PDF
        </button>
      </div>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-sm"><AlertCircle className="h-4 w-4" /> {error}</div>}
      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2 text-green-700 text-sm animate-in slide-in-from-top-2 fade-in duration-300">
          <CheckCircle2 className="h-4 w-4" /> {success}
        </div>
      )}
      
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="p-4 text-sm font-semibold text-slate-600">Patient</th>
                <th className="p-4 text-sm font-semibold text-slate-600">Doctor & Specialization</th>
                <th className="p-4 text-sm font-semibold text-slate-600">Date & Time</th>
                <th className="p-4 text-sm font-semibold text-slate-600">Status</th>
                <th className="p-4 text-sm font-semibold text-slate-600 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.length === 0 ? (
                <tr><td colSpan="5" className="p-8 text-center text-slate-500">No appointments found.</td></tr>
              ) : (
                appointments.map(appt => (
                  <tr key={appt.id} className="hover:bg-slate-50 transition">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{appt.patient_name}</p>
                      <p className="text-xs text-slate-500">{appt.patient_phone}</p>
                      {appt.is_escalated && (
                        <span className={`mt-1 inline-block text-[10px] font-bold px-2 py-0.5 rounded shadow-sm ${appt.urgency_level === 'HIGH' ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'}`}>
                          AI ESCALATED - {appt.urgency_level || 'MEDIUM'}
                        </span>
                      )}
                      {appt.is_reappointment && (
                        <span className="mt-1 inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-700 border border-indigo-200">
                          FOLLOW-UP
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-slate-800">{appt.doctor_name}</p>
                      <p className="text-xs text-green-600 font-medium">{appt.specialization}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-medium flex items-center gap-1 text-slate-700"><Clock className="h-3.5 w-3.5" /> {appt.preferred_date}</p>
                      <p className="text-xs text-slate-500">{appt.preferred_time}</p>
                    </td>
                    <td className="p-4">
                      <span className={`text-xs font-bold px-3 py-1 rounded-full border ${statusColors[appt.status]}`}>
                        {appt.status}
                      </span>
                      {appt.status === 'REJECTED' && appt.decline_reason && (
                        <p className="text-[10px] text-red-500 mt-1 max-w-[150px] truncate" title={appt.decline_reason}>Reason: {appt.decline_reason}</p>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {appt.status === 'PENDING' && (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleAccept(appt.id)} className="bg-green-100 text-green-700 p-2 rounded-lg hover:bg-green-200 transition" title="Accept">
                            <Check className="h-4 w-4" />
                          </button>
                          <button onClick={() => setDeclineModal({ show: true, id: appt.id, reason: '' })} className="bg-red-100 text-red-700 p-2 rounded-lg hover:bg-red-200 transition" title="Decline">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                      {appt.status === 'CONFIRMED' && (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleComplete(appt.id)} className="bg-blue-100 text-blue-700 p-2 rounded-lg hover:bg-blue-200 transition flex items-center gap-1 text-xs font-bold" title="Mark as Completed">
                            <CheckCircle2 className="h-4 w-4" /> Complete
                          </button>
                        </div>
                      )}
                      {appt.status === 'COMPLETED' && (
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => {
                              setReappointModal({
                                show: true,
                                appointmentId: appt.id,
                                patientName: appt.patient_name,
                                doctorName: appt.doctor_name,
                              });
                            }}
                            className="bg-violet-50 text-violet-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-violet-100 transition flex items-center gap-1"
                          >
                            <RefreshCw className="h-3.5 w-3.5" /> Reappoint
                          </button>
                          <button 
                            onClick={() => {
                              setUploadModal({ show: true, patientId: appt.patient_id, patientName: appt.patient_name });
                              setFormData(prev => ({
                                ...prev, 
                                doctor_id: appt.doctor_id || '',
                                record_date: appt.preferred_date || ''
                              }));
                            }} 
                            className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-indigo-100 transition flex items-center gap-1"
                          >
                            <Upload className="h-3.5 w-3.5" /> Upload Record
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Decline Modal */}
      {declineModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Decline Appointment</h3>
            <form onSubmit={handleDecline}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1">Reason for declining *</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-red-500 outline-none" 
                  placeholder="e.g. Doctor is on leave" 
                  value={declineModal.reason} 
                  onChange={e => setDeclineModal({...declineModal, reason: e.target.value})} 
                  required 
                />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setDeclineModal({ show: false, id: '', reason: '' })} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700">Decline Appointment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reappoint Modal */}
      {reappointModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl animate-in zoom-in-95 fade-in duration-200">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Schedule Reappointment</h3>
                <p className="text-sm text-slate-500 mt-0.5">For <span className="font-semibold text-slate-700">{reappointModal.patientName}</span></p>
              </div>
              <button onClick={() => setReappointModal({ show: false, appointmentId: '', patientName: '', doctorName: '' })} className="text-slate-400 hover:text-slate-600 transition">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-violet-50 border border-violet-100 rounded-xl p-3 mb-5 flex items-center gap-3">
              <div className="bg-violet-100 p-2 rounded-lg">
                <RefreshCw className="h-5 w-5 text-violet-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-violet-800">Follow-up with Dr. {reappointModal.doctorName}</p>
                <p className="text-xs text-violet-600">Same doctor & facility as original appointment</p>
              </div>
            </div>

            <form onSubmit={handleReappoint} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-violet-600" /> Reappointment Date *
                </label>
                <DatePicker
                  selected={reappointData.reappointment_date}
                  onChange={(date) => setReappointData({ ...reappointData, reappointment_date: date })}
                  minDate={new Date()}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-violet-500 outline-none text-sm font-medium"
                  placeholderText="Select a date"
                  required
                  dateFormat="yyyy-MM-dd"
                  wrapperClassName="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-violet-600" /> Reappointment Time *
                </label>
                <input
                  type="time"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-violet-500 outline-none text-sm font-medium"
                  value={reappointData.reappointment_time}
                  onChange={(e) => setReappointData({ ...reappointData, reappointment_time: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1.5">Note / Reason</label>
                <select
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-violet-500 outline-none text-sm font-medium"
                  value={reappointData.reappointment_note}
                  onChange={(e) => setReappointData({ ...reappointData, reappointment_note: e.target.value })}
                >
                  <option value="Follow-up health checkup">Follow-up health checkup</option>
                  <option value="Medical progress checkup">Medical progress checkup</option>
                  <option value="Post-treatment review">Post-treatment review</option>
                  <option value="Lab results review">Lab results review</option>
                  <option value="Medication adjustment">Medication adjustment</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReappointModal({ show: false, appointmentId: '', patientName: '', doctorName: '' })}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reappointing}
                  className="px-5 py-2.5 bg-violet-600 text-white rounded-xl font-bold hover:bg-violet-700 disabled:opacity-50 flex items-center gap-2 transition shadow-sm"
                >
                  {reappointing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                  {reappointing ? 'Scheduling...' : 'Schedule Reappointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {uploadModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full my-8">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Upload Record for {uploadModal.patientName}</h3>
              <button onClick={() => setUploadModal({ show: false, patientId: '', patientName: '', doctorId: '' })}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Doctor *</label>
                <select className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.doctor_id} onChange={e => setFormData({...formData, doctor_id: e.target.value})} required>
                  <option value="">Select Doctor</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
                  <input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Type *</label>
                  <select className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.record_type} onChange={e => setFormData({...formData, record_type: e.target.value})}>
                    <option value="Lab Report">Lab Report</option>
                    <option value="Prescription">Prescription</option>
                    <option value="Vaccination">Vaccination</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Date *</label><input type="date" className="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none" value={formData.record_date} onChange={e => setFormData({...formData, record_date: e.target.value})} required /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">Notes</label><input type="text" className="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1">File (PDF/JPG/PNG, max 10MB) *</label><input type="file" accept=".pdf,.jpg,.jpeg,.png" className="w-full" onChange={e => setSelectedFile(e.target.files[0])} required /></div>
              
              <button type="submit" disabled={uploading} className="w-full bg-blue-600 text-white font-bold py-3 px-6 rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {uploading ? 'Uploading...' : 'Upload Record'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalAppointments;
