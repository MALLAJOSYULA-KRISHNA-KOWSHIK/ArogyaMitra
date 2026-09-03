import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useTranslation } from 'react-i18next';
import { useTTS } from '../context/TTSContext';
import { 
  Stethoscope, ShieldAlert, Send, Activity, 
  MapPin, CalendarHeart, AlertTriangle, ChevronRight, Bot, Phone, WifiOff 
} from 'lucide-react';

const SymptomAssessment = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { speak, isSpeaking, stop } = useTTS();
  
  // State from voice navigation or generic
  const initialSymptom = location.state?.symptom || 'general_symptoms';
  const initialSpecialty = location.state?.specialty || 'General Medicine';
  
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [history, setHistory] = useState([]);
  const [askedQuestions, setAskedQuestions] = useState([]);
  const [extractedAnswers, setExtractedAnswers] = useState({});
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [offlineStep, setOfflineStep] = useState(0);
  
  const [isComplete, setIsComplete] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState(null);
  
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, isComplete]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initial load - Fetch the first question from the LLM
  useEffect(() => {
    const startAssessment = async () => {
      setIsTyping(true);
      if (isOffline) {
        setTimeout(() => {
          setMessages([{
            id: Date.now(),
            sender: 'ai',
            text: "You are currently offline. I can still help you determine if you need immediate care. Are you experiencing severe chest pain, difficulty breathing, or severe bleeding? (Please answer Yes or No)"
          }]);
          setOfflineStep(1);
          setIsTyping(false);
          speak("You are currently offline. Are you experiencing severe chest pain, difficulty breathing, or severe bleeding?");
        }, 600);
        return;
      }
      
      try {
        const langCode = i18n.language.startsWith('hi') ? 'hi' : 
                         i18n.language.startsWith('te') ? 'te' : 'en';
                         
        const res = await api.post('/symptom-assessment/chat', {
          language: langCode,
          symptom: initialSymptom,
          history: [],
          asked_questions: [],
          extracted_answers: {}
        });
        
        const data = res.data;
        
        if (data.asked_questions) setAskedQuestions(data.asked_questions);
        if (data.extracted_answers) setExtractedAnswers(data.extracted_answers);

        if (data.is_complete) {
          setIsComplete(true);
          setAssessmentResult(data);
        } else {
          setMessages([{
            id: Date.now(),
            sender: 'ai',
            text: data.next_question
          }]);
          speak(data.next_question);
        }
      } catch (error) {
        console.error("Assessment start error", error);
        setMessages([{
          id: Date.now(),
          sender: 'ai',
          text: t('common.error', 'An error occurred.')
        }]);
      } finally {
        setIsTyping(false);
      }
    };
    
    startAssessment();
    
    return () => {
      stop();
    };
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    
    const userMessage = input.trim();
    setInput('');
    
    // Add user message to chat UI
    setMessages(prev => [...prev, {
      id: Date.now(),
      sender: 'user',
      text: userMessage
    }]);
    
    // Last AI question is the last message from 'ai'
    const lastAiMsg = [...messages].reverse().find(m => m.sender === 'ai')?.text || '';
    
    const newHistory = [...history, {
      question: lastAiMsg,
      answer: userMessage
    }];
    setHistory(newHistory);
    
    setIsTyping(true);
    
    if (isOffline) {
      setTimeout(() => {
        const answer = userMessage.toLowerCase();
        const isYes = answer.includes('yes') || answer.includes('yeah') || answer.includes('yep') || answer === 'y';
        
        if (offlineStep === 1) {
          if (isYes) {
            setIsComplete(true);
            setAssessmentResult({
              requires_urgent_care: true,
              priority: 'CRITICAL',
              specialty: 'Emergency Medicine',
              care_type: 'emergency',
              possible_categories: ['Critical Emergency'],
              disclaimer: "Offline Assessment: Based on your input, you may have a critical emergency."
            });
            speak("Your symptoms require immediate medical evaluation.");
          } else {
            setMessages(prev => [...prev, {
              id: Date.now(),
              sender: 'ai',
              text: "Is your symptom causing severe pain, high fever (above 102°F), or significant distress? (Yes/No)"
            }]);
            setOfflineStep(2);
            speak("Is your symptom causing severe pain or high fever?");
          }
        } else if (offlineStep === 2) {
          setIsComplete(true);
          if (isYes) {
            setAssessmentResult({
              requires_urgent_care: false,
              priority: 'HIGH',
              specialty: initialSpecialty || 'General Medicine',
              care_type: 'regular',
              possible_categories: ['Severe Symptom'],
              disclaimer: "Offline Assessment: Your symptom appears severe. Please see a doctor soon."
            });
          } else {
            setAssessmentResult({
              requires_urgent_care: false,
              priority: 'LOW',
              specialty: initialSpecialty || 'General Medicine',
              care_type: 'regular',
              possible_categories: ['Mild Symptom'],
              disclaimer: "Offline Assessment: Your symptom appears mild. You can find nearby care below."
            });
          }
          speak("Assessment complete. Please review the recommended actions.");
        }
        setIsTyping(false);
      }, 800);
      return;
    }

    try {
      const langCode = i18n.language.startsWith('hi') ? 'hi' : 
                       i18n.language.startsWith('te') ? 'te' : 'en';
                       
      const res = await api.post('/symptom-assessment/chat', {
        language: langCode,
        symptom: initialSymptom,
        history: newHistory,
        asked_questions: askedQuestions,
        extracted_answers: extractedAnswers
      });
      
      const data = res.data;
      
      if (data.asked_questions) setAskedQuestions(data.asked_questions);
      if (data.extracted_answers) setExtractedAnswers(data.extracted_answers);

      if (data.is_complete) {
        setIsComplete(true);
        setAssessmentResult(data);
        if (data.requires_urgent_care) {
            speak("Your symptoms may require immediate medical evaluation.");
        } else {
            speak("Assessment complete. Please review the recommended actions.");
        }
      } else {
        setMessages(prev => [...prev, {
          id: Date.now(),
          sender: 'ai',
          text: data.next_question
        }]);
        speak(data.next_question);
      }
    } catch (error) {
      console.error("Assessment chat error", error);
      setMessages(prev => [...prev, {
        id: Date.now(),
        sender: 'ai',
        text: t('common.error', 'An error occurred.')
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  const navigateToFindCare = () => {
    if (!assessmentResult) return;
    navigate('/find-care', {
      state: {
        symptom: initialSymptom,
        specialty: assessmentResult.specialty,
        care_type: assessmentResult.care_type,
        priority: assessmentResult.priority?.toLowerCase() || 'medium',
        assessment_completed: true
      }
    });
  };

  const getPriorityColor = (priority) => {
    switch(priority?.toUpperCase()) {
      case 'CRITICAL': return 'bg-red-600 text-white';
      case 'HIGH': return 'bg-orange-500 text-white';
      case 'MEDIUM': return 'bg-yellow-500 text-white';
      case 'LOW': return 'bg-green-500 text-white';
      default: return 'bg-blue-500 text-white';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row pb-24 md:pb-0">
      {/* Sidebar Info (Desktop) */}
      <div className="hidden md:flex md:w-1/3 lg:w-1/4 bg-white border-r border-gray-200 flex-col">
        <div className="p-6 bg-blue-50 border-b border-blue-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <Stethoscope className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-gray-800">AI Symptom Guide</h1>
          </div>
          <p className="text-sm text-blue-800">
            I'll ask a few questions to better understand your symptoms.
          </p>
        </div>
        
        <div className="p-6 flex-1 flex flex-col gap-6">
          {isOffline && (
            <div className="bg-orange-50 border border-orange-200 p-4 rounded-xl flex items-start gap-3 animate-in fade-in">
              <WifiOff className="h-5 w-5 text-orange-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-orange-800 mb-1">Offline Mode</p>
                <p className="text-xs text-orange-700 leading-relaxed">
                  You are offline. We are using a simplified symptom checker.
                </p>
              </div>
            </div>
          )}

          <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
            <p className="text-sm text-yellow-800 font-medium leading-relaxed">
              This assessment is for educational purposes only. It is not a diagnosis. 
              Always consult a qualified healthcare professional.
            </p>
          </div>
          
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Assessment Status</h3>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
              <span className="text-sm text-gray-600">Symptom Context</span>
              <span className="text-sm font-medium text-gray-900 bg-white px-2 py-1 rounded shadow-sm">
                {initialSymptom.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-[100dvh] md:h-screen">
        {/* Mobile Header */}
        <div className="md:hidden bg-white shadow-sm p-4 flex items-center justify-between z-10 sticky top-0">
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-blue-600" />
            <h1 className="font-bold text-gray-800">Symptom Guide</h1>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 space-y-6">
          {!isComplete ? (
            <>
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-[85%] md:max-w-[70%] gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    {msg.sender === 'ai' && (
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-1">
                        <Bot className="h-4 w-4 text-blue-600" />
                      </div>
                    )}
                    <div 
                      className={`px-4 py-3 rounded-2xl shadow-sm text-[15px] leading-relaxed ${
                        msg.sender === 'user' 
                          ? 'bg-blue-600 text-white rounded-tr-sm' 
                          : 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="flex max-w-[80%] gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="px-4 py-4 rounded-2xl bg-white border border-gray-100 rounded-tl-sm flex items-center gap-1.5 shadow-sm">
                      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="max-w-2xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                {/* Result Header */}
                <div className={`${assessmentResult.requires_urgent_care ? 'bg-red-50 border-b border-red-100' : 'bg-blue-50 border-b border-blue-100'} p-6 md:p-8 text-center`}>
                  {assessmentResult.requires_urgent_care ? (
                    <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 ring-8 ring-red-50">
                      <ShieldAlert className="h-8 w-8" />
                    </div>
                  ) : (
                    <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 ring-8 ring-blue-50">
                      <Activity className="h-8 w-8" />
                    </div>
                  )}
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Assessment Complete</h2>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-semibold tracking-wide mt-2 shadow-sm border border-black/5">
                    <span className="text-gray-600">Urgency:</span>
                    <span className={`px-2 py-0.5 rounded ${getPriorityColor(assessmentResult.priority)}`}>
                      {assessmentResult.priority || 'MEDIUM'}
                    </span>
                  </div>
                </div>

                <div className="p-6 md:p-8 space-y-8">
                  {/* Emergency Warning */}
                  {assessmentResult.requires_urgent_care && (
                    <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex gap-3">
                      <AlertTriangle className="h-6 w-6 text-red-500 shrink-0" />
                      <div>
                        <h3 className="text-red-800 font-bold mb-1">Urgent Medical Attention Required</h3>
                        <p className="text-red-700 text-sm">Your symptoms may require immediate medical evaluation. Do not wait.</p>
                      </div>
                    </div>
                  )}

                  {/* Possible Causes */}
                  {assessmentResult.possible_categories && assessmentResult.possible_categories.length > 0 && (
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                        <Activity className="h-5 w-5 text-gray-400" />
                        Possible Categories
                      </h3>
                      <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
                        <ul className="space-y-3">
                          {assessmentResult.possible_categories.map((cat, idx) => (
                            <li key={idx} className="flex items-start gap-3">
                              <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></div>
                              <span className="text-gray-700 leading-relaxed">{cat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Disclaimer */}
                  <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl">
                    <p className="text-sm text-yellow-800 font-medium leading-relaxed">
                      ⚠️ {assessmentResult.disclaimer}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 flex flex-col sm:flex-row gap-4 border-t border-gray-100">
                    <button
                      onClick={navigateToFindCare}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 px-6 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-[0.98]"
                    >
                      <MapPin className="h-5 w-5" />
                      Find Nearby Care
                    </button>
                    <button
                      onClick={() => navigate('/appointments')}
                      className="flex-1 bg-white hover:bg-gray-50 text-gray-800 border-2 border-gray-200 py-3.5 px-6 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                    >
                      <CalendarHeart className="h-5 w-5" />
                      Book Appointment
                    </button>
                  </div>
                  
                  {assessmentResult.requires_urgent_care && (
                    <a href="tel:112" className="w-full bg-red-600 hover:bg-red-700 text-white py-4 px-6 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-600/30 active:scale-[0.98]">
                      <Phone className="h-5 w-5" />
                      CALL 112 (EMERGENCY)
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input Area */}
        {!isComplete && (
          <div className="bg-white border-t border-gray-200 p-4 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
            <div className="max-w-4xl mx-auto relative flex items-center">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your answer here..."
                disabled={isTyping}
                className="w-full bg-gray-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-2xl py-3.5 pl-5 pr-14 transition-all disabled:opacity-50"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isTyping}
                className="absolute right-2 p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-all shadow-sm active:scale-95"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SymptomAssessment;
