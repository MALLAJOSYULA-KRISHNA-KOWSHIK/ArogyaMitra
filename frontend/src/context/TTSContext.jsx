import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';

const TTSContext = createContext();

export const useTTS = () => {
  return useContext(TTSContext);
};

export const TTSProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speechQueue = useRef([]);
  const isSpeakingRef = useRef(false);

  // Fallback for language
  const getLangCode = useCallback((langStr) => {
    const langMap = { 'en': 'en-IN', 'hi': 'hi-IN', 'te': 'te-IN' };
    return langMap[langStr?.substring(0, 2)] || 'en-IN';
  }, []);

  // Process the queue recursively
  const processQueue = useCallback(() => {
    if (!window.speechSynthesis) return;
    if (speechQueue.current.length === 0) {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
      return;
    }

    // If currently speaking, don't start another
    if (window.speechSynthesis.speaking && isSpeakingRef.current) {
       return;
    }

    const nextChunk = speechQueue.current.shift();
    if (!nextChunk) {
        processQueue();
        return;
    }

    isSpeakingRef.current = true;
    setIsSpeaking(true);

    const utterance = new SpeechSynthesisUtterance(nextChunk.text);
    utterance.lang = nextChunk.lang;
    utterance.rate = 0.9;

    utterance.onend = () => {
      isSpeakingRef.current = false;
      processQueue();
    };

    utterance.onerror = (e) => {
      console.error("SpeechSynthesisUtterance error:", e);
      isSpeakingRef.current = false;
      processQueue();
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  /**
   * Global speak function.
   * @param {string} text - The text to speak.
   * @param {object} options - Options { interrupt: boolean, lang: string }
   */
  const speak = useCallback((text, options = {}) => {
    if (!window.speechSynthesis || !text) return;

    const shouldInterrupt = options.interrupt !== false; // Default to true for simplicity if not specified, but let's default to false if we want queueing.
    // Wait, the prompt said: cancel only the previous assistant response when appropriate.
    // Let's explicitly check `options.interrupt`
    
    if (options.interrupt) {
      window.speechSynthesis.cancel();
      speechQueue.current = [];
      isSpeakingRef.current = false;
    }

    const languageToUse = options.lang || getLangCode(i18n.language);

    // Chunking logic for long texts
    // Split by common sentence endings
    const chunks = text.match(/[^.!?]+[.!?]+|\s*[^.!?]+\s*$/g) || [text];
    
    const newChunks = chunks
      .map(c => c.trim())
      .filter(c => c.length > 0)
      .map(c => ({ text: c, lang: languageToUse }));

    speechQueue.current.push(...newChunks);

    if (!isSpeakingRef.current) {
      processQueue();
    }
  }, [i18n.language, getLangCode, processQueue]);

  const stop = useCallback(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    speechQueue.current = [];
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, []);

  // Clean up ONLY on full app unmount.
  // We DO NOT cancel on `location` change.
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return (
    <TTSContext.Provider value={{ speak, stop, isSpeaking }}>
      {children}
    </TTSContext.Provider>
  );
};

