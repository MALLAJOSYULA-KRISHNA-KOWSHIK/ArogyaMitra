import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useTTS } from '../context/TTSContext';

/**
 * Reusable hook for field-level voice guidance.
 * Speaks a translated guidance message when a field receives focus.
 * Prevents duplicate announcements using a ref to track the last spoken field.
 *
 * Usage:
 *   const { getFieldProps } = useFieldVoiceGuide();
 *   <input {...getFieldProps('register_name')} />
 *
 * The fieldKey maps to `voice_field.<fieldKey>` in the translation files.
 */
const useFieldVoiceGuide = () => {
  const { t } = useTranslation();
  const { speak } = useTTS();
  const lastSpokenRef = useRef('');
  const debounceRef = useRef(null);

  /**
   * Speak a guidance message for a specific field key.
   * Prevents duplicate speech if the same field is focused repeatedly.
   */
  const speakFieldGuide = useCallback((fieldKey) => {
    if (!fieldKey) return;

    // Prevent duplicate announcements
    if (lastSpokenRef.current === fieldKey) return;

    // Clear any pending debounced speech
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      const text = t(`voice_field.${fieldKey}`, { defaultValue: '' });
      if (text) {
        lastSpokenRef.current = fieldKey;
        speak(text, { interrupt: true });
      }
    }, 200); // 200ms debounce
  }, [t, speak]);

  /**
   * Returns an onFocus handler to attach to an input element.
   * Example: <input onFocus={getFieldFocus('register_name')} />
   */
  const getFieldFocus = useCallback((fieldKey) => {
    return () => speakFieldGuide(fieldKey);
  }, [speakFieldGuide]);

  /**
   * Returns props object to spread on an input/select element.
   * Example: <input {...getFieldProps('register_name')} />
   */
  const getFieldProps = useCallback((fieldKey) => {
    return {
      onFocus: () => speakFieldGuide(fieldKey),
    };
  }, [speakFieldGuide]);

  /**
   * Manually speak a voice_field key (useful for success/error messages).
   * Resets the lastSpoken tracker so it always speaks.
   */
  const speakMessage = useCallback((fieldKey) => {
    const text = t(`voice_field.${fieldKey}`, { defaultValue: '' });
    if (text) {
      lastSpokenRef.current = ''; // Reset so it always speaks
      speak(text, { interrupt: true });
    }
  }, [t, speak]);

  /**
   * Reset the tracker (e.g. when navigating away or switching tabs).
   */
  const resetTracker = useCallback(() => {
    lastSpokenRef.current = '';
  }, []);

  return { getFieldProps, getFieldFocus, speakFieldGuide, speakMessage, resetTracker };
};

export default useFieldVoiceGuide;
