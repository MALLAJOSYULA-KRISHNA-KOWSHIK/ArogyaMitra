import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { HeartPulse, Loader2, AlertCircle, CheckCircle2, Camera, X, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useFieldVoiceGuide from '../hooks/useFieldVoiceGuide';

const Register = () => {
  const [formData, setFormData] = useState({
    phone_number: '',
    password: '',
    confirmPassword: '',
    email: '',
    full_name: '',
    date_of_birth: '',
    gender: 'MALE',
    village_town: '',
    district: '',
    state: '',
    blood_group: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Face Registration State
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [faceImage, setFaceImage] = useState(null);
  const [showCamera, setShowCamera] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { register } = useAuth();
  const { t } = useTranslation();
  const { getFieldProps, speakMessage } = useFieldVoiceGuide();

  const fromVoice = location.state?.fromVoice;

  useEffect(() => {
    if (window.speechSynthesis && !fromVoice) {
      window.speechSynthesis.cancel();
    }
    return () => {
      stopCamera();
    };
  }, [fromVoice]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setStream(mediaStream);
      setShowCamera(true);
    } catch (err) {
      setError("Unable to access camera. Please allow camera permissions.");
    }
  };

  useEffect(() => {
    if (showCamera && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [showCamera, stream]);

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

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      speakMessage('error_password_mismatch');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        phone_number: formData.phone_number,
        password: formData.password,
        email: formData.email || null,
        role: 'PATIENT',
        face_image: faceImage, // Send base64 image if captured
        profile: {
          full_name: formData.full_name,
          date_of_birth: formData.date_of_birth,
          gender: formData.gender,
          village_town: formData.village_town,
          district: formData.district,
          state: formData.state,
          preferred_language: 'en',
        },
      };
      await register(payload);
      setSuccess('Registration successful! Redirecting to login...');
      speakMessage('register_success');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(detail || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white p-8 rounded-3xl shadow-lg border border-gray-100 my-8">
        <div className="flex flex-col items-center mb-8">
          <HeartPulse className="text-green-600 h-12 w-12 mb-3" />
          <h2 className="text-3xl font-bold text-gray-900">{t('auth.register_title')}</h2>
          <p className="text-gray-500 mt-2 text-center">Join ArogyaMitra to manage your health</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-sm">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-2 text-green-700 text-sm">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            {success}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.full_name')} *</label>
            <input
              type="text"
              name="full_name"
              id="register-full-name"
              aria-label={t('profile.full_name')}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
              placeholder="Raju Kumar"
              value={formData.full_name}
              onChange={handleChange}
              required
              disabled={loading}
              {...getFieldProps('register_name')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.phone')} *</label>
            <input
              type="tel"
              name="phone_number"
              id="register-phone"
              aria-label={t('auth.phone')}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
              placeholder="9876543210"
              value={formData.phone_number}
              onChange={handleChange}
              required
              disabled={loading}
              {...getFieldProps('register_phone')}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.email')} (optional)</label>
            <input
              type="email"
              name="email"
              id="register-email"
              aria-label={t('profile.email')}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
              placeholder="email@example.com"
              value={formData.email}
              onChange={handleChange}
              disabled={loading}
              {...getFieldProps('register_email')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('auth.password')} *</label>
              <input
                type="password"
                name="password"
                id="register-password"
                aria-label={t('auth.password')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                required
                disabled={loading}
                {...getFieldProps('register_password')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm {t('auth.password')} *</label>
              <input
                type="password"
                name="confirmPassword"
                id="register-confirm-password"
                aria-label="Confirm password"
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                disabled={loading}
                {...getFieldProps('register_confirm_password')}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.dob')} *</label>
              <input
                type="date"
                name="date_of_birth"
                id="register-dob"
                aria-label={t('profile.dob')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
                value={formData.date_of_birth}
                onChange={handleChange}
                required
                disabled={loading}
                {...getFieldProps('register_dob')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.gender')} *</label>
              <select
                name="gender"
                id="register-gender"
                aria-label={t('profile.gender')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
                value={formData.gender}
                onChange={handleChange}
                disabled={loading}
                {...getFieldProps('register_gender')}
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-bold text-card-foreground mb-1.5">Blood Group (Optional)</label>
              <select
                className="w-full px-5 py-3.5 rounded-2xl border border-border bg-background text-foreground text-sm font-medium focus:ring-2 focus:ring-primary outline-none transition shadow-sm appearance-none"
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
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.village')} *</label>
            <input
              type="text"
              name="village_town"
              id="register-village"
              aria-label={t('profile.village')}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
              placeholder="Rampur"
              value={formData.village_town}
              onChange={handleChange}
              required
              disabled={loading}
              {...getFieldProps('register_village')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.district')} *</label>
              <input
                type="text"
                name="district"
                id="register-district"
                aria-label={t('profile.district')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
                placeholder="Vizianagaram"
                value={formData.district}
                onChange={handleChange}
                required
                disabled={loading}
                {...getFieldProps('register_district')}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.state')} *</label>
              <input
                type="text"
                name="state"
                id="register-state"
                aria-label={t('profile.state')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-green-500 outline-none transition"
                placeholder="Andhra Pradesh"
                value={formData.state}
                onChange={handleChange}
                required
                disabled={loading}
                {...getFieldProps('register_state')}
              />
            </div>
          </div>

          {/* Face Capture Section */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <label className="block text-sm font-bold text-gray-900 mb-2">Enable Face Login (Optional)</label>
            <p className="text-xs text-gray-500 mb-4">Capture your face to log in easily without a password in the future.</p>
            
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
                    <Camera className="h-5 w-5" /> Take Photo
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
              <button
                type="button"
                onClick={startCamera}
                className="w-full border-2 border-dashed border-gray-300 rounded-2xl p-8 flex flex-col items-center justify-center text-gray-500 hover:text-green-600 hover:border-green-400 hover:bg-green-50 transition"
              >
                <Camera className="h-8 w-8 mb-2" />
                <span className="font-semibold text-sm">Tap to Register Face</span>
              </button>
            )}
            
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <button
            type="submit"
            id="register-submit-btn"
            disabled={loading}
            className="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4"
            {...getFieldProps('register_submit')}
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                {t('common.loading')}
              </>
            ) : (
              t('auth.register_btn')
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-gray-600 text-sm">
            {t('auth.have_account')} <Link to="/login" className="text-green-600 font-bold hover:underline">{t('auth.login_btn')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
