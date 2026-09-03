import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Volume2, VolumeX, Play } from 'lucide-react';

const VoiceOnboarding = () => {
  const { isAuthenticated } = useAuth();
  const { t, i18n } = useTranslation();
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayFailed, setAutoplayFailed] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  
  // Track current language to restart if it changes during playback
  const currentLangRef = useRef(i18n.language);
  // Track if we are intentionally playing to differentiate from ended events
  const isIntentionallyPlayingRef = useRef(false);

  // Stop speech
  const stopSpeech = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    isIntentionallyPlayingRef.current = false;
  }, []);

  // Start speech
  const playSpeech = useCallback(() => {
    if (!window.speechSynthesis) return;

    // Stop anything currently playing
    stopSpeech();

    const scriptText = t('voice_guide.script');
    if (!scriptText) return;

    const utterance = new SpeechSynthesisUtterance(scriptText);

    // Determine language based on current i18n
    const langMap = { 'en': 'en-IN', 'hi': 'hi-IN', 'te': 'te-IN' };
    utterance.lang = langMap[i18n.language?.substring(0, 2)] || 'en-IN';
    utterance.rate = 0.9;

    utterance.onstart = () => {
      setIsPlaying(true);
      isIntentionallyPlayingRef.current = true;
      setAutoplayFailed(false);
      setHasPlayed(true);
    };

    utterance.onend = () => {
      setIsPlaying(false);
      isIntentionallyPlayingRef.current = false;
    };

    utterance.onerror = (e) => {
      if (e.error === 'not-allowed') {
        // Autoplay blocked by browser
        setAutoplayFailed(true);
      }
      setIsPlaying(false);
      isIntentionallyPlayingRef.current = false;
    };

    window.speechSynthesis.speak(utterance);
    
    // Fallback detection for browsers that silently drop autoplay without throwing error
    setTimeout(() => {
      if (!window.speechSynthesis.speaking && !isIntentionallyPlayingRef.current) {
        setAutoplayFailed(true);
        setIsPlaying(false);
      }
    }, 500);

  }, [t, i18n.language, stopSpeech]);

  // Initial autoplay attempt
  useEffect(() => {
    // Only attempt autoplay once when the component mounts
    if (!hasPlayed && !isAuthenticated && window.speechSynthesis) {
      // Small delay to allow DOM to render before attempting speech
      const timer = setTimeout(() => {
        playSpeech();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [hasPlayed, isAuthenticated, playSpeech]);

  // Handle language changes
  useEffect(() => {
    if (currentLangRef.current !== i18n.language) {
      currentLangRef.current = i18n.language;
      // If it was playing, restart it in the new language
      if (isPlaying || isIntentionallyPlayingRef.current) {
        playSpeech();
      }
    }
  }, [i18n.language, isPlaying, playSpeech]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (window.speechSynthesis && isIntentionallyPlayingRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Don't render for authenticated users
  if (isAuthenticated) return null;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 mt-6 flex justify-center z-40 relative">
      {autoplayFailed && !isPlaying && !hasPlayed ? (
        <button 
          onClick={() => {
            setAutoplayFailed(false);
            playSpeech();
          }}
          className="bg-primary text-primary-foreground font-bold px-6 py-4 rounded-xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex items-center gap-3 w-full sm:w-auto justify-center border-2 border-primary-foreground animate-bounce"
        >
          <Volume2 className="h-6 w-6" />
          {t('voice_guide.tap_to_hear')}
        </button>
      ) : isPlaying ? (
        <div className="bg-primary/10 border border-primary/20 p-2 rounded-full shadow-sm flex items-center gap-3 pr-2 w-full sm:w-auto backdrop-blur-sm">
          <div className="flex items-center gap-2 pl-4">
            <Volume2 className="h-5 w-5 text-primary animate-pulse" />
            <span className="text-primary font-bold text-sm hidden sm:inline">{t('voice_guide.speaking')}</span>
          </div>
          <button 
            onClick={stopSpeech}
            className="bg-card hover:bg-destructive hover:text-destructive-foreground text-foreground px-4 py-2 rounded-full text-sm font-bold shadow-sm transition-colors flex items-center gap-2"
          >
            <VolumeX className="h-4 w-4" />
            {t('voice_guide.stop')}
          </button>
        </div>
      ) : (
        <button 
          onClick={playSpeech}
          className="bg-card hover:bg-primary/10 border border-border text-foreground px-6 py-3 rounded-full text-sm font-bold shadow-sm hover:shadow transition-all flex items-center gap-2"
        >
          <Play className="h-4 w-4 text-primary" />
          {t('voice_guide.listen_to_guide')}
        </button>
      )}
    </div>
  );
};

export default VoiceOnboarding;
