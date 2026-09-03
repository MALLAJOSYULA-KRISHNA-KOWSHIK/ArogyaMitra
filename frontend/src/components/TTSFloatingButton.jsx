import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useTTS } from '../context/TTSContext';
import useGlobalTTS from '../hooks/useGlobalTTS';

const TTSFloatingButton = () => {
  const { isTTSEnabled, toggleTTS } = useTTS();
  
  // Initialize the global listener hook
  useGlobalTTS();

  return (
    <button
      id="tts-toggle-btn"
      onClick={toggleTTS}
      className={`fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-6 md:bottom-6 md:right-6 p-4 rounded-full shadow-2xl z-50 transition-all duration-300 flex items-center justify-center ${
        isTTSEnabled 
          ? 'bg-primary text-white scale-110 shadow-primary/50' 
          : 'bg-card text-muted-foreground border-2 border-border hover:border-primary hover:text-primary'
      }`}
      aria-label={isTTSEnabled ? "Disable Voice Reader" : "Enable Voice Reader"}
      title={isTTSEnabled ? "Disable Voice Reader" : "Enable Voice Reader"}
    >
      {isTTSEnabled ? (
        <Volume2 className="h-6 w-6 animate-pulse" />
      ) : (
        <VolumeX className="h-6 w-6" />
      )}
      
      {/* Optional: Small badge to show it's on */}
      {isTTSEnabled && (
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-secondary border-2 border-white"></span>
        </span>
      )}
    </button>
  );
};

export default TTSFloatingButton;
