import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, MapPin, Phone, Mail, Edit, LogOut, Loader2, AlertCircle, CheckCircle2, Save, Download, QrCode, Camera, X, RefreshCw } from 'lucide-react';
import QRCode from 'react-qr-code';
import api from '../api/axios';
import { generateHealthCardPDF } from '../utils/pdfGenerator';

const Profile = () => {
  const { user, logout, updateProfile, token } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [qrToken, setQrToken] = useState('');
  const { t } = useTranslation();
  const qrRef = useRef();
  const [generatingCard, setGeneratingCard] = useState(false);
  
  // Card Security State
  const [cardStatus, setCardStatus] = useState(null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [cardPin, setCardPin] = useState('');
  const [generatedRawToken, setGeneratedRawToken] = useState('');

  // Face Capture State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [faceImage, setFaceImage] = useState(null);
  const [showCamera, setShowCamera] = useState(false);

  const profile = user?.profile;

  const [formData, setFormData] = useState({
    full_name: profile?.full_name || '',
    date_of_birth: profile?.date_of_birth || '',
    gender: profile?.gender || 'MALE',
    village_town: profile?.village_town || '',
    district: profile?.district || '',
    state: profile?.state || '',
    preferred_language: profile?.preferred_language || 'en',
    blood_group: profile?.blood_group || '',
  });

  const fetchCardStatus = async () => {
    try {
      const res = await api.get('/users/me/card/status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCardStatus(res.data);
    } catch (err) {
      console.error("Could not fetch card status", err);
    }
  };

  useEffect(() => {
    if (token) fetchCardStatus();
  }, [token]);

  useEffect(() => {
    if (showCamera && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [showCamera, stream]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setStream(mediaStream);
      setShowCamera(true);
      setError('');
    } catch (err) {
      setError("Unable to access camera. Please allow camera permissions.");
    }
  };

  const captureFace = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      setFaceImage(dataUrl);
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const handleUpdate = async (e) => {
    e.preventDefault(); 
    setSubmitting(true); 
    setError(''); 
    setSuccess('');
    
    try {
      const payload = { ...formData };
      if (faceImage) {
        payload.face_image = faceImage;
      }
      
      await updateProfile(payload);
      setSuccess('Profile updated successfully!'); 
      setEditing(false);
      setFaceImage(null); // Reset face image state after successful save
    } catch (err) { 
      setError(err.response?.data?.detail || 'Update failed'); 
    } finally { 
      setSubmitting(false); 
    }
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  const handleSetupCard = async (e) => {
    e.preventDefault();
    if (cardPin.length !== 4) return setError('PIN must be 4 digits.');
    setError(''); setSubmitting(true);
    try {
      const res = await api.post('/users/me/card/setup', { pin: cardPin }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGeneratedRawToken(res.data.raw_token);
      setQrToken(res.data.raw_token); // Temporarily for PDF generation
      setSuccess('Card generated successfully. Please download your PDF now.');
      setShowSetupModal(false);
      setCardPin('');
      fetchCardStatus();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to setup card');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLockCard = async () => {
    setError(''); setSubmitting(true);
    try {
      await api.post('/users/me/card/lock', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('Card locked successfully.');
      setShowLockModal(false);
      fetchCardStatus();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to lock card');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockCard = async () => {
    setError(''); setSubmitting(true);
    try {
      await api.post('/users/me/card/unlock', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess('Card unlocked successfully.');
      fetchCardStatus();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to unlock card');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplaceCard = async (e) => {
    e.preventDefault();
    if (cardPin.length !== 4) return setError('PIN must be 4 digits.');
    setError(''); setSubmitting(true);
    try {
      const res = await api.post('/users/me/card/replace', { new_pin: cardPin }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGeneratedRawToken(res.data.raw_token);
      setQrToken(res.data.raw_token); // Temporarily for PDF generation
      setSuccess('Card replaced successfully. Please download your new PDF now.');
      setShowReplaceModal(false);
      setCardPin('');
      fetchCardStatus();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to replace card');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadQR = () => {
    const svg = qrRef.current.querySelector('svg');
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 80;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 20, 20);
      ctx.fillStyle = "black";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(profile?.full_name || "ArogyaMitra Health ID", canvas.width / 2, canvas.height - 20);
      
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `HealthID_${user?.phone_number}.png`;
      downloadLink.href = `${pngFile}`;
      downloadLink.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  const handleDownloadHealthCard = async () => {
    setGeneratingCard(true);
    try {
      if (!qrRef.current) return;
      const svg = qrRef.current.querySelector('svg');
      const svgData = new XMLSerializer().serializeToString(svg);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();
      
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const qrCanvasDataUrl = canvas.toDataURL("image/png");
        
        generateHealthCardPDF(user, qrCanvasDataUrl);
        setGeneratingCard(false);
      };
      img.onerror = () => {
        setError("Unable to generate the QR code. Please try again.");
        setGeneratingCard(false);
      }
      img.src = "data:image/svg+xml;base64," + btoa(svgData);
    } catch (err) {
      console.error(err);
      setError("Unable to generate your health card. Please try again.");
      setGeneratingCard(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">{t('profile.title')}</h1>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-sm"><AlertCircle className="h-4 w-4" /> {error}</div>}
      {success && <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2 text-green-700 text-sm"><CheckCircle2 className="h-4 w-4" /> {success}</div>}

      {!editing ? (
        <div className="bg-white p-6 rounded-2xl border border-gray-100 space-y-4 shadow-sm">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-20 w-20 rounded-full overflow-hidden border-2 border-green-100 bg-green-50 flex items-center justify-center shrink-0">
              {profile?.profile_picture ? (
                <img src={profile.profile_picture} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-green-600" />
              )}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{profile?.full_name || 'User'}</h2>
              <p className="text-gray-500 capitalize">{user?.role?.toLowerCase()}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-gray-600"><Phone className="h-4 w-4 text-gray-400" /> {user?.phone_number}</div>
            {user?.email && <div className="flex items-center gap-2 text-gray-600"><Mail className="h-4 w-4 text-gray-400" /> {user.email}</div>}
            <div className="flex items-center gap-2 text-gray-600"><MapPin className="h-4 w-4 text-gray-400" /> {profile?.village_town}, {profile?.district}</div>
            <div className="flex items-center gap-2 text-gray-600">{t('profile.state')}: {profile?.state}</div>
            <div className="flex items-center gap-2 text-gray-600">{t('profile.gender')}: {profile?.gender}</div>
            <div className="flex items-center gap-2 text-gray-600">{t('profile.dob')}: {profile?.date_of_birth}</div>
            <div className="flex items-center gap-2 text-gray-600">Blood Group: {profile?.blood_group || 'Not provided'}</div>
          </div>
          <div className="flex gap-3 mt-6 pt-4 border-t border-gray-100">
            <button onClick={() => setEditing(true)} className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-green-700 transition flex items-center gap-2"><Edit className="h-4 w-4" /> {t('profile.edit')}</button>
            <button onClick={handleLogout} className="bg-red-50 text-red-600 px-5 py-2.5 rounded-xl font-medium hover:bg-red-100 transition flex items-center gap-2"><LogOut className="h-4 w-4" /> {t('logout')}</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleUpdate} className="bg-white p-6 rounded-2xl border border-gray-100 space-y-4 shadow-sm">
          <div><label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.full_name')}</label><input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none" value={formData.full_name} onChange={(e) => setFormData({...formData, full_name: e.target.value})} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.dob')}</label><input type="date" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none" value={formData.date_of_birth} onChange={(e) => setFormData({...formData, date_of_birth: e.target.value})} required /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.gender')}</label><select className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none" value={formData.gender} onChange={(e) => setFormData({...formData, gender: e.target.value})}><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.village')}</label><input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none" value={formData.village_town} onChange={(e) => setFormData({...formData, village_town: e.target.value})} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.district')}</label><input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none" value={formData.district} onChange={(e) => setFormData({...formData, district: e.target.value})} required /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.state')}</label><input type="text" className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none" value={formData.state} onChange={(e) => setFormData({...formData, state: e.target.value})} required /></div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Blood Group (Optional)</label>
            <select
              className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none appearance-none"
              value={formData.blood_group}
              onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
            >
              <option value="">Select Blood Group</option>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
            </select>
          </div>
          
          {/* Face Capture Section for Edit Profile */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <label className="block text-sm font-bold text-gray-900 mb-2">Profile Picture & Face Login</label>
            <p className="text-xs text-gray-500 mb-4">Update your face image to be displayed on your profile and used for Face Login.</p>
            
            {showCamera ? (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute top-3 right-3 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 shadow-md"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                  <button
                    type="button"
                    onClick={captureFace}
                    className="bg-white text-green-700 font-bold px-6 py-2 rounded-full shadow-lg border-2 border-transparent hover:border-green-500 transition flex items-center gap-2"
                  >
                    <Camera className="h-5 w-5" /> Capture New Photo
                  </button>
                </div>
              </div>
            ) : faceImage ? (
              <div className="relative rounded-2xl overflow-hidden bg-gray-100 aspect-video flex items-center justify-center border-2 border-green-500">
                <img src={faceImage} alt="Captured Face" className="w-full h-full object-cover transform scale-x-[-1]" />
                <div className="absolute inset-0 bg-green-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-16 w-16 text-green-500 shadow-sm rounded-full bg-white/80" />
                </div>
                <button
                  type="button"
                  onClick={() => { setFaceImage(null); startCamera(); }}
                  className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white text-gray-700 font-bold px-4 py-2 rounded-full shadow-md text-sm flex items-center gap-2 hover:bg-gray-50"
                >
                  <RefreshCw className="h-4 w-4" /> Retake Photo
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="h-20 w-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-50 shrink-0">
                  {profile?.profile_picture ? (
                    <img src={profile.profile_picture} alt="Current" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-gray-400">
                      <User className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={startCamera}
                  className="border border-gray-300 rounded-xl px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition flex items-center gap-2"
                >
                  <Camera className="h-4 w-4" /> 
                  {profile?.profile_picture ? 'Update Photo' : 'Add Photo'}
                </button>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="flex gap-3 mt-4">
            <button type="submit" disabled={submitting} className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 flex items-center gap-2">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} {submitting ? t('common.loading') : t('profile.save')}
            </button>
            <button type="button" onClick={() => { setEditing(false); stopCamera(); setFaceImage(null); }} className="bg-gray-100 text-gray-600 px-5 py-2.5 rounded-xl font-medium hover:bg-gray-200">{t('appointments.cancel')}</button>
          </div>
        </form>
      )}

      {/* Card Security Section */}
      {!editing && (
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-primary mb-4">
            <QrCode className="h-6 w-6" />
            <h3 className="text-xl font-bold">My Arogyamitra Card</h3>
          </div>
          
          {cardStatus?.has_card ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-gray-50 p-4 rounded-xl border border-gray-200">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Card Status</p>
                  <p className={`font-bold ${cardStatus.status === 'ACTIVE' ? 'text-green-600' : 'text-red-600'}`}>
                    {cardStatus.status}
                  </p>
                </div>
                {cardStatus.status === 'ACTIVE' && (
                  <div className="flex gap-2">
                    <button onClick={() => setShowLockModal(true)} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm font-bold hover:bg-red-100 transition">
                      Lock Card
                    </button>
                    <button onClick={() => setShowReplaceModal(true)} className="bg-gray-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-gray-800 transition">
                      Replace Card
                    </button>
                  </div>
                )}
                {cardStatus.status === 'LOCKED' && (
                  <div className="flex gap-2">
                    <button onClick={handleUnlockCard} disabled={submitting} className="bg-green-50 text-green-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-100 transition">
                      {submitting ? 'Unlocking...' : 'Unlock Card'}
                    </button>
                    <button onClick={() => setShowReplaceModal(true)} className="bg-gray-900 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-gray-800 transition">
                      Replace Card
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 text-center space-y-3">
              <p className="text-gray-600">You haven't set up your secure Arogyamitra Card yet.</p>
              <button onClick={() => setShowSetupModal(true)} className="bg-primary text-primary-foreground font-bold px-6 py-2.5 rounded-full hover:bg-brand-hover transition shadow-sm">
                Set Up Card
              </button>
            </div>
          )}
          
          {/* Show QR and Download option if card is active */}
          {cardStatus?.status === 'ACTIVE' && cardStatus.raw_token && (
             <div className="mt-6 border-t pt-6">
                {generatedRawToken && (
                  <div className="p-4 bg-green-50 border border-green-200 rounded-xl mb-4 text-green-800 text-sm font-medium flex items-start gap-2">
                     <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                     <p>Your card has been generated. You can download your Health Card PDF now, or anytime from this page.</p>
                  </div>
                )}
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                  <div className="flex-1 space-y-2 text-center md:text-left">
                    <button 
                      onClick={handleDownloadHealthCard}
                      disabled={generatingCard}
                      className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-green-700 transition flex items-center gap-2 disabled:opacity-50 mx-auto md:mx-0"
                    >
                      {generatingCard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} 
                      Download Health Card
                    </button>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm" ref={qrRef}>
                    <QRCode value={cardStatus.raw_token} size={150} level="H" />
                  </div>
                </div>
             </div>
          )}
        </div>
      )}

      {/* Setup Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
           <form onSubmit={handleSetupCard} className="bg-white rounded-2xl p-6 w-full max-w-sm space-y-4">
              <h3 className="text-lg font-bold text-gray-900">Create Card PIN</h3>
              <p className="text-sm text-gray-500">Create a 4-digit PIN for your new Arogyamitra card. You will need this PIN to log in.</p>
              <input
                 type="password"
                 maxLength={4}
                 placeholder="****"
                 className="w-full text-center text-2xl tracking-[1em] px-4 py-3 rounded-xl border border-gray-300 outline-none font-mono"
                 value={cardPin}
                 onChange={(e) => setCardPin(e.target.value.replace(/\D/g, ''))}
                 autoFocus
              />
              <div className="flex gap-3 pt-2">
                 <button type="submit" disabled={cardPin.length !== 4 || submitting} className="flex-1 bg-primary text-white font-bold py-2.5 rounded-xl hover:bg-brand-hover disabled:opacity-50">
                    Create
                 </button>
                 <button type="button" onClick={() => { setShowSetupModal(false); setCardPin(''); }} className="flex-1 bg-gray-100 text-gray-700 font-bold py-2.5 rounded-xl hover:bg-gray-200">
                    Cancel
                 </button>
              </div>
           </form>
        </div>
      )}

      {/* Replace Modal */}
      {showReplaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
           <form onSubmit={handleReplaceCard} className="bg-white rounded-2xl p-6 w-full max-w-sm space-y-4">
              <h3 className="text-lg font-bold text-gray-900">Replace Card</h3>
              <p className="text-sm text-gray-500">This will invalidate your old card. Create a new 4-digit PIN.</p>
              <input
                 type="password"
                 maxLength={4}
                 placeholder="****"
                 className="w-full text-center text-2xl tracking-[1em] px-4 py-3 rounded-xl border border-gray-300 outline-none font-mono"
                 value={cardPin}
                 onChange={(e) => setCardPin(e.target.value.replace(/\D/g, ''))}
                 autoFocus
              />
              <div className="flex gap-3 pt-2">
                 <button type="submit" disabled={cardPin.length !== 4 || submitting} className="flex-1 bg-gray-900 text-white font-bold py-2.5 rounded-xl hover:bg-gray-800 disabled:opacity-50">
                    Replace
                 </button>
                 <button type="button" onClick={() => { setShowReplaceModal(false); setCardPin(''); }} className="flex-1 bg-gray-100 text-gray-700 font-bold py-2.5 rounded-xl hover:bg-gray-200">
                    Cancel
                 </button>
              </div>
           </form>
        </div>
      )}

      {/* Lock Modal */}
      {showLockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
           <div className="bg-white rounded-2xl p-6 w-full max-w-sm space-y-4">
              <h3 className="text-lg font-bold text-red-600">Lock Card</h3>
              <p className="text-sm text-gray-600">Are you sure you want to lock your Arogyamitra card? The QR code on this card will no longer work.</p>
              <div className="flex gap-3 pt-2">
                 <button onClick={handleLockCard} disabled={submitting} className="flex-1 bg-red-600 text-white font-bold py-2.5 rounded-xl hover:bg-red-700 disabled:opacity-50">
                    {submitting ? 'Locking...' : 'Yes, Lock Card'}
                 </button>
                 <button onClick={() => setShowLockModal(false)} className="flex-1 bg-gray-100 text-gray-700 font-bold py-2.5 rounded-xl hover:bg-gray-200">
                    Cancel
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
export default Profile;
