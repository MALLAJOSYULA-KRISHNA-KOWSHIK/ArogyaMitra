import { useEffect, useRef } from 'react';
import { useTTS } from '../context/TTSContext';

const useGlobalTTS = () => {
  const { isTTSEnabled, speakText } = useTTS();
  const hoverTimer = useRef(null);
  const lastSpokenText = useRef("");

  useEffect(() => {
    if (!isTTSEnabled) {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
      lastSpokenText.current = "";
      return;
    }

    const handleInteraction = (e) => {
      // Don't trigger if hovering over the TTS toggle button itself
      if (e.target.closest('#tts-toggle-btn')) return;

      // Find the closest meaningful text container
      const target = e.target.closest('h1, h2, h3, h4, h5, h6, p, span, a, button, li, label, th, td');
      
      if (target) {
        // Prefer aria-label over innerText for better accessibility reading
        const textToRead = target.getAttribute('aria-label') || target.innerText;
        
        if (textToRead && textToRead.trim() !== "") {
          const cleanText = textToRead.trim();
          
          // Avoid repeatedly reading the exact same text if hovering slightly differently inside the same block
          if (lastSpokenText.current !== cleanText) {
            if (hoverTimer.current) clearTimeout(hoverTimer.current);
            
            // Add a small debounce so it doesn't trigger wildly while moving mouse quickly
            hoverTimer.current = setTimeout(() => {
              speakText(cleanText);
              lastSpokenText.current = cleanText;
            }, 300); // 300ms delay
          }
        }
      }
    };

    // Add listeners for both hover and keyboard focus
    document.addEventListener('mouseover', handleInteraction);
    document.addEventListener('focusin', handleInteraction);

    return () => {
      document.removeEventListener('mouseover', handleInteraction);
      document.removeEventListener('focusin', handleInteraction);
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, [isTTSEnabled, speakText]);

};

export default useGlobalTTS;
