import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HeartPulse, Loader2, AlertCircle, QrCode, Phone, User, Camera, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import QRScanner from '../components/QRScanner';
import useFieldVoiceGuide from '../hooks/useFieldVoiceGuide';

const Login = () => {
  const [loginMethod, setLoginMethod] = useState('phone'); // 'phone', 'qr', 'face'
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // QR Login State
  const [verificationId, setVerificationId] = useState(null);
  const [pin, setPin] = useState('');
  
  // Face Login State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [showCamera, setShowCamera] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login, verifyQR, qrPinLogin, faceLogin } = useAuth();
  const { t } = useTranslation();
  const { getFieldProps, speakMessage, resetTracker } = useFieldVoiceGuide();

  const from = location.state?.from?.pathname || '/dashboard';
  const fromVoice = location.state?.fromVoice;

  // Stop any playing voice guide when entering login, unless navigated from voice assistant
  useEffect(() => {
    if (window.speechSynthesis && !fromVoice) {
      window.speechSynthesis.cancel();
    }
    return () => stopCamera();
  }, [fromVoice]);

  useEffect(() => {
    if (showCamera && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [showCamera, stream]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const userData = await login(phone, password);
      speakMessage('login_success');
      redirectUser(userData);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || 'Login failed. Please check your credentials.');
      speakMessage('login_error_invalid');
    } finally {
      setLoading(false);
    }
  };

  const handleQRScanSuccess = async (qrToken) => {
    setError('');
    setLoading(true);
    try {
      const vId = await verifyQR(qrToken);
      setVerificationId(vId);
      speakMessage('qr_recognized'); // We need to add this to translations
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or locked QR code.');
    } finally {
      setLoading(false);
    }
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    if (!pin || pin.length !== 4) {
      setError('Please enter a 4-digit PIN.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const userData = await qrPinLogin(verificationId, pin);
      speakMessage('login_success');
      redirectUser(userData);
    } catch (err) {
      setError(err.response?.data?.detail || 'Incorrect PIN.');
    } finally {
      setLoading(false);
    }
  };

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

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowCamera(false);
  };

  const captureFaceAndLogin = async () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const faceImage = canvas.toDataURL('image/jpeg', 0.8);
      stopCamera();
      
      setLoading(true);
      setError('');
      try {
        const userData = await faceLogin(faceImage);
        speakMessage('login_success');
        redirectUser(userData);
      } catch (err) {
        const detail = err.response?.data?.detail;
        setError(detail || 'Face not recognized. Please try again or use another login method.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleMethodSwitch = (method) => {
    setLoginMethod(method);
    setError('');
    setVerificationId(null);
    setPin('');
    resetTracker();
    stopCamera();
    if (method === 'qr') {
      speakMessage('login_qr');
    } else if (method === 'face') {
      speakMessage('login_face');
    } else if (method === 'phone') {
      speakMessage('login_phone');
    }
  };

  const redirectUser = (userData) => {
    const isHospital = Boolean(userData?.role && ['HEALTH_WORKER', 'ADMIN'].includes(userData.role) && userData.managed_facility_id);
    const isSuperAdmin = userData?.role === 'SUPER_ADMIN';
    
    if (isSuperAdmin) {
      navigate('/admin', { replace: true });
    } else if (isHospital) {
      navigate('/hospital/dashboard', { replace: true });
    } else {
      navigate(from, { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border shadow-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="bg-primary/10 p-3 rounded-2xl mb-4">
            <HeartPulse className="text-primary h-8 w-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-foreground tracking-tight">{t('auth.login_title')}</h2>
          <p className="text-muted-foreground mt-2 text-sm text-center font-medium">
            {loginMethod === 'phone' ? 'Enter your credentials to access the portal' : 
             loginMethod === 'face' ? t('auth.face_instruction') : 'Scan your Health ID QR code'}
          </p>
        </div>

        {/* Login Method Toggle */}
        <div className="flex bg-muted p-1 rounded-2xl mb-8 border border-border overflow-x-auto hide-scrollbar">
          <button
            onClick={() => handleMethodSwitch('phone')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap px-2 ${
              loginMethod === 'phone' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Phone className="h-4 w-4" /> Password
          </button>
          <button
            onClick={() => handleMethodSwitch('face')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap px-2 ${
              loginMethod === 'face' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <User className="h-4 w-4" /> {t('auth.login_face')}
          </button>
          <button
            onClick={() => handleMethodSwitch('qr')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-all whitespace-nowrap px-2 ${
              loginMethod === 'qr' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <QrCode className="h-4 w-4" /> QR Code
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-2xl flex items-center gap-2 text-destructive text-sm font-bold shadow-sm">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            {error}
          </div>
        )}

        {loginMethod === 'phone' ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-1.5">{t('auth.phone')}</label>
              <input
                type="tel"
                className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition shadow-sm"
                placeholder="8888888888"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                disabled={loading}
                {...getFieldProps('login_phone')}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-1.5">{t('auth.password')}</label>
              <input
                type="password"
                className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition shadow-sm"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                {...getFieldProps('login_password')}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 bg-primary text-primary-foreground font-bold text-sm rounded-full hover:bg-brand-hover hover:-translate-y-0.5 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {t('common.loading')}
                </>
              ) : (
                t('auth.login_btn')
              )}
            </button>
          </form>
        ) : loginMethod === 'face' ? (
          <div className="space-y-5">
            <div className="text-center mb-2">
               <p className="text-sm font-bold text-card-foreground">{t('auth.zero_touch_face')}</p>
               <p className="text-xs text-muted-foreground mt-1">{t('auth.no_phone_required')}</p>
            </div>
            
            {showCamera ? (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video flex items-center justify-center border-2 border-primary shadow-sm">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
                <button
                  type="button"
                  onClick={stopCamera}
                  className="absolute top-2 right-2 bg-destructive text-destructive-foreground p-1.5 rounded-full hover:bg-destructive/90 shadow-md"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                  <button
                    type="button"
                    onClick={captureFaceAndLogin}
                    disabled={loading}
                    className="bg-primary text-primary-foreground font-bold px-6 py-2 rounded-full shadow-lg hover:bg-brand-hover transition flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-5 w-5" />}
                    {t('auth.scan_verify')}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                disabled={loading}
                className="w-full border-2 border-dashed border-primary/40 rounded-2xl p-8 flex flex-col items-center justify-center text-muted-foreground hover:text-primary hover:border-primary hover:bg-primary/5 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                <Camera className="h-8 w-8 mb-2 text-primary" />
                <span className="font-bold text-sm text-foreground">{t('auth.tap_camera')}</span>
                <span className="text-xs mt-1">{t('auth.look_straight')}</span>
              </button>
            )}
            
            <canvas ref={canvasRef} className="hidden" />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-6 w-full">
            {!verificationId ? (
              <>
                <p className="text-center text-sm font-medium text-muted-foreground">{t('auth.scan_qr_instruction', 'Scan your Arogyamitra QR card.')}</p>
                <div className="rounded-2xl overflow-hidden border-2 border-primary/20 bg-muted/30 aspect-square w-full max-w-[280px]">
                  <QRScanner onScanSuccess={handleQRScanSuccess} />
                </div>
              </>
            ) : (
              <form onSubmit={handlePinSubmit} className="w-full max-w-[280px] space-y-6 animate-in fade-in zoom-in duration-300">
                <div className="text-center">
                  <p className="font-bold text-foreground mb-2">{t('auth.qr_recognized', 'Card recognized.')}</p>
                  <p className="text-sm text-muted-foreground">{t('auth.enter_pin_instruction', 'Please enter your 4-digit card PIN.')}</p>
                </div>
                
                <div className="flex justify-center">
                  <input
                    type="password"
                    maxLength={4}
                    className="w-48 text-center text-3xl tracking-widest px-4 py-4 rounded-xl border-2 border-primary/40 focus:border-primary outline-none bg-background font-mono shadow-sm"
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="****"
                    autoFocus
                  />
                </div>
                
                <button
                  type="submit"
                  disabled={loading || pin.length !== 4}
                  className="w-full h-14 bg-primary text-primary-foreground font-bold text-sm rounded-full hover:bg-brand-hover hover:-translate-y-0.5 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  {t('common.continue', 'Continue')}
                </button>
                
                <button
                  type="button"
                  onClick={() => { setVerificationId(null); setPin(''); }}
                  className="w-full bg-transparent text-muted-foreground py-2 text-sm font-bold hover:text-foreground transition"
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-8 text-center flex flex-col gap-3">
          <p className="text-muted-foreground text-sm font-medium">
            {t('auth.no_account')} <Link to="/register" className="text-primary font-bold hover:underline">{t('auth.register_btn')}</Link>
          </p>
          <div className="w-16 h-px bg-border mx-auto my-2"></div>
          <Link to="/login?role=worker" className="text-muted-foreground hover:text-primary text-sm font-bold transition-colors">
            Health Worker Login
          </Link>
        </div>

        <div className="mt-8 flex flex-col gap-3">
          <div className="p-4 bg-muted/50 rounded-2xl border border-border">
            <p className="text-foreground text-xs uppercase tracking-widest font-extrabold mb-1.5">Patient Demo</p>
            <p className="text-muted-foreground text-sm font-medium">Phone <span className="font-bold text-foreground">8888888888</span> • Pass <span className="font-bold text-foreground">Demo@123</span></p>
          </div>
          <div className="p-4 bg-primary/5 rounded-2xl border border-primary/20">
            <p className="text-primary text-xs uppercase tracking-widest font-extrabold mb-1.5">Hospital / Worker Demo</p>
            <p className="text-primary/80 text-sm font-medium">Phone <span className="font-bold text-primary">9999999999</span> • Pass <span className="font-bold text-primary">Demo@123</span></p>
          </div>
          <div className="p-4 bg-amber-500/5 rounded-2xl border border-amber-500/20">
            <p className="text-amber-600 text-xs uppercase tracking-widest font-extrabold mb-1.5">Admin Dashboard</p>
            <p className="text-amber-600/80 text-sm font-medium">Phone <span className="font-bold text-amber-600">1111111111</span> • Pass <span className="font-bold text-amber-600">Admin@123</span></p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
