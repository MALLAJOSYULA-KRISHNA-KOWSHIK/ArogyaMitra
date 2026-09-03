import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useTTS } from '../context/TTSContext';

const useVoiceAssistant = () => {
  const { i18n } = useTranslation();
  const { speak, stop } = useTTS();
  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [processingSteps, setProcessingSteps] = useState([]);
  const [isActive, setIsActive] = useState(false); // Controls the modal visibility

  const startListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition is not supported in this browser. Please try Chrome or Edge.");
      return;
    }

    setError(null);
    setTranscript('');
    setProcessingSteps([]);
    setIsActive(true);
    
    const recognition = new SpeechRecognition();
    const langMap = { 'en': 'en-IN', 'hi': 'hi-IN', 'te': 'te-IN' };
    recognition.lang = langMap[i18n.language?.substring(0, 2)] || 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onstart = () => setIsListening(true);
    
    recognition.onerror = (e) => { 
      console.error("Speech recognition error:", e.error); 
      setIsListening(false);
      if (e.error === 'not-allowed') {
        setError('Microphone access denied. Please allow microphone permission.');
      } else if (e.error === 'no-speech') {
        setError('No speech detected. Please try again.');
        setTimeout(() => setIsActive(false), 2000);
      } else if (e.error === 'aborted') {
        // User cancelled, no error needed
        setIsActive(false);
      } else {
        setError(`Speech error: ${e.error}`);
        setTimeout(() => setIsActive(false), 2000);
      }
    };
    
    recognition.onend = () => setIsListening(false);

    recognition.onresult = async (event) => {
      setIsListening(false);
      setIsProcessing(true);
      
      const heard = event.results[0][0].transcript;
      const confidence = event.results[0][0].confidence;
      setTranscript(heard);
      console.log(`Voice heard: "${heard}" (confidence: ${(confidence * 100).toFixed(1)}%)`);
      
      try {
        setProcessingSteps(['Understanding request...']);
        
        const langNameMap = { 'en': 'English', 'hi': 'Hindi', 'te': 'Telugu' };
        const selectedLanguage = langNameMap[i18n.language?.substring(0, 2)] || 'English';

        const response = await api.post('/api/v1/voice/parse', {
          user_text: heard,
          selected_language: selectedLanguage
        });

        const { intent, specialty, tts_feedback, extracted_time, extracted_date, extracted_doctor_name, urgency, action, symptom, priority, care_type } = response.data;
        console.log("Voice AI result:", { intent, specialty, tts_feedback, extracted_time, extracted_date, extracted_doctor_name, urgency, action, symptom, priority, care_type });
        
        setProcessingSteps(prev => [...prev, 'Finding suitable care...']);
        
        // Speak the feedback back to the user
        if (tts_feedback) {
          speak(tts_feedback, { interrupt: true, lang: recognition.lang });
        }

        // Map intent to route and navigate with context
        const intentRoutes = {
          'book_appointment': '/appointments',
          'find_hospital': '/find-care',
          'find_nearby_care': '/find-care',
          'medicine_reminder': '/reminders',
          'view_records': '/health-records',
          'emergency': action === 'FIND_EMERGENCY_FACILITY' ? '/emergency-discovery' : '/appointments?escalated=true&urgency=HIGH&openForm=true',
          'navigate_home': '/dashboard',
          'navigate_profile': '/profile',
          'navigate_login': '/login',
          'navigate_register': '/register',
          'symptom_assessment': '/symptom-assessment',
        };

        const targetRoute = intentRoutes[intent];
        
        if (targetRoute) {
          setTimeout(() => setProcessingSteps(prev => [...prev, 'Checking nearby facilities...']), 600);
          setTimeout(() => setProcessingSteps(prev => [...prev, 'Routing...']), 1200);

          // Delay navigation so user hears the TTS first
          setTimeout(() => {
            setIsActive(false);
            navigate(targetRoute, { 
              state: { 
                fromVoice: true,
                specialty: specialty !== 'None' ? specialty : null,
                voiceIntent: intent,
                openForm: intent === 'book_appointment' || intent === 'emergency',
                preferredTime: extracted_time || null,
                preferredDate: extracted_date || null,
                doctorName: extracted_doctor_name || null,
                urgency: urgency || "LOW",
                action: action || "NAVIGATE",
                symptom: symptom || null,
                priority: priority || null,
                careType: care_type || null
              } 
            });
          }, 1800);
        } else if (intent === 'clarify') {
          // Don't navigate, just show the error
          setError(tts_feedback || 'Could not understand. Please try again.');
          // Clear error after 4 seconds
          setTimeout(() => {
            setError(null);
            setIsActive(false);
          }, 4000);
        }
      } catch (err) {
        console.error("Voice parse API error:", err);
        const message = err.response?.data?.detail || 'Could not process voice command. Please try again.';
        setError(message);
        
        speak("Sorry, I could not process your request. Please try again.", { interrupt: true, lang: 'en-IN' });
        setTimeout(() => setError(null), 5000);
      } finally {
        setIsProcessing(false);
      }
    };

    recognition.start();
  }, [i18n.language, navigate]);

  const closeVoice = useCallback(() => {
    setIsActive(false);
    setIsListening(false);
    setIsProcessing(false);
    stop(); // Explicitly stop speech when modal is closed
  }, [stop]);

  return { isActive, isListening, isProcessing, error, transcript, processingSteps, startListening, closeVoice };
};

export default useVoiceAssistant;
