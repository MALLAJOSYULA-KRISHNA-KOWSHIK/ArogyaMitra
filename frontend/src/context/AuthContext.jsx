import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('arogyamitra_token'));
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      localStorage.setItem('arogyamitra_user', JSON.stringify(res.data));
    } catch (err) {
      // Token invalid or expired
      setToken(null);
      setUser(null);
      localStorage.removeItem('arogyamitra_token');
      localStorage.removeItem('arogyamitra_user');
    }
  }, []);

  // On mount: if token exists, hydrate user from API
  useEffect(() => {
    const init = async () => {
      if (token) {
        await fetchProfile();
      }
      setLoading(false);
    };
    init();
  }, [token, fetchProfile]);

  const login = async (phone_number, password) => {
    const res = await api.post('/auth/login', { phone_number, password });
    const { access_token } = res.data;
    localStorage.setItem('arogyamitra_token', access_token);
    setToken(access_token);
    // Fetch full user profile
    const profileRes = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    setUser(profileRes.data);
    localStorage.setItem('arogyamitra_user', JSON.stringify(profileRes.data));
    return profileRes.data;
  };

  const verifyQR = async (qrToken) => {
    const res = await api.post('/auth/qr/verify', { token: qrToken });
    return res.data.verification_id;
  };

  const qrPinLogin = async (verificationId, pin) => {
    const res = await api.post('/auth/qr/pin', { verification_id: verificationId, pin });
    const { access_token } = res.data;
    localStorage.setItem('arogyamitra_token', access_token);
    setToken(access_token);
    const profileRes = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    setUser(profileRes.data);
    localStorage.setItem('arogyamitra_user', JSON.stringify(profileRes.data));
    return profileRes.data;
  };

  const faceLogin = async (face_image) => {
    const res = await api.post('/kiosk/scan-face', { image_base64: face_image });
    const { access_token } = res.data;
    localStorage.setItem('arogyamitra_token', access_token);
    setToken(access_token);
    const profileRes = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${access_token}` }
    });
    setUser(profileRes.data);
    localStorage.setItem('arogyamitra_user', JSON.stringify(profileRes.data));
    return profileRes.data;
  };

  const register = async (userData) => {
    const { face_image, ...restUserData } = userData;
    const res = await api.post('/auth/register', restUserData);
    
    // Register face via new Kiosk API if provided
    if (face_image && res.data.id) {
        await api.post('/kiosk/register-face', {
            user_id: res.data.id,
            image_base64: face_image
        });
    }
    return res.data;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('arogyamitra_token');
    localStorage.removeItem('arogyamitra_user');
  };

  const updateProfile = async (profileData) => {
    const { face_image, ...restProfileData } = profileData;
    const res = await api.put('/users/me', restProfileData);
    
    // Update face via new Kiosk API if provided
    if (face_image && user?.id) {
        await api.post('/kiosk/register-face', {
            user_id: user.id,
            image_base64: face_image
        });
    }
    
    // Refresh user state
    const updatedUserRes = await api.get('/auth/me');
    setUser(updatedUserRes.data);
    localStorage.setItem('arogyamitra_user', JSON.stringify(updatedUserRes.data));
    return updatedUserRes.data;
  };

  const isHospitalUser = user && ['HEALTH_WORKER', 'ADMIN'].includes(user.role) && user.managed_facility_id;
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token && !!user,
    isHospitalUser,
    isSuperAdmin,
    login,
    verifyQR,
    qrPinLogin,
    faceLogin,
    register,
    logout,
    updateProfile,
    fetchProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

