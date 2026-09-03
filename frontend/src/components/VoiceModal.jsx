import React from 'react';
import { Mic, X, CheckCircle2, Loader2, Volume2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const VoiceModal = ({ 
  isActive, 
  isListening, 
  isProcessing, 
  transcript, 
  error, 
  processingSteps, 
  onClose,
  startListening
}) => {
  const { t } = useTranslation();

  if (!isActive) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/50 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-background w-full max-w-md mx-4 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[500px]">
        {/* Header */}
        <div className="bg-primary p-4 flex justify-between items-center text-primary-foreground">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            <span className="font-bold">ArogyaMitra Voice</span>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-black/10 rounded-full transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 flex flex-col justify-center relative">
          
          {/* Main Status Text */}
          <div className="text-center mb-8">
            <h2 className="text-2xl font-extrabold text-foreground mb-2">
              {isListening ? 'Listening...' : isProcessing ? 'Processing...' : 'How can we help?'}
            </h2>
            <p className="text-muted-foreground font-medium">
              {isListening ? 'Speak your symptoms or request clearly.' : 'Tap the microphone to speak in Telugu or English.'}
            </p>
          </div>

          {/* Transcript / Result Box */}
          {(transcript || error) && (
            <div className="bg-card border border-border p-5 rounded-2xl mb-8 shadow-sm text-center">
              {error ? (
                <p className="text-destructive font-bold">{error}</p>
              ) : (
                <p className="text-foreground text-lg font-bold">"{transcript}"</p>
              )}
            </div>
          )}

          {/* Progress Indicator */}
          {processingSteps.length > 0 && !error && (
            <div className="space-y-3 mb-8 px-4">
              {processingSteps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-3 text-sm font-bold text-primary animate-in slide-in-from-left-2 fade-in">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>{step}</span>
                </div>
              ))}
              {isProcessing && (
                <div className="flex items-center gap-3 text-sm font-bold text-muted-foreground mt-2 animate-pulse">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Working on it...</span>
                </div>
              )}
            </div>
          )}

          {/* Mic Button */}
          <div className="absolute bottom-10 left-0 right-0 flex justify-center">
            <button
              onClick={startListening}
              disabled={isListening || isProcessing}
              className={`h-20 w-20 rounded-full shadow-soft flex items-center justify-center transition-all duration-300 transform ${
                isListening ? 'bg-secondary text-secondary-foreground scale-110 animate-pulse' :
                isProcessing ? 'bg-accent text-accent-foreground scale-95 opacity-80' :
                'bg-primary text-primary-foreground hover:bg-brand-hover hover:scale-105'
              }`}
            >
              <Mic className={`h-8 w-8 ${isListening ? 'animate-bounce' : ''}`} />
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};

export default VoiceModal;
