from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Literal, Optional
import instructor
from openai import OpenAI
import os
import logging
import asyncio
import re
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

router = APIRouter()

SYSTEM_PROMPT = """You are a healthcare voice assistant for ArogyaMitra. Analyze the user's speech and extract:
1. intent: What they want to do
2. specialty: Medical department if mentioned
3. tts_feedback: Short reply in {selected_language} (under 12 words)

INTENTS: book_appointment, find_hospital, medicine_reminder, view_records, emergency, navigate_home, navigate_profile, navigate_login, navigate_register, what_is_arogyamitra, clarify
SPECIALTIES: General Medicine, Orthopedics, Cardiology, Pediatrics, Gynecology, Ophthalmology, Dermatology, ENT, Neurology, None

User said: "{user_input}"
Language: {selected_language}

Reply ONLY with valid JSON."""

class VoiceRequest(BaseModel):
    user_text: str
    selected_language: str

class NavigationCommand(BaseModel):
    intent: str
    specialty: str = "None"
    tts_feedback: str = ""
    extracted_date: Optional[str] = None
    extracted_time: Optional[str] = None
    extracted_doctor_name: Optional[str] = None
    transcript: str = ""
    urgency: str = "LOW"
    action: str = "FIND_FACILITY"
    symptom: Optional[str] = None
    priority: Optional[str] = None
    care_type: Optional[str] = None

# ─── Keyword-based intent router (fast, reliable) ───────────────────────────

KEYWORD_RULES = [
    # Book appointment keywords (EN, HI, TE)
    {
        "patterns": [
            r"(book|appointment|appoint|schedule|checkup|dikhana|dikhao|అపాయింట్మెంట్|డాక్టర్|చెక్-అప్|చూపించుకోవాలి|బుక్|अपॉइंटमेंट|डॉक्टर|चेकअप|दिखाना|बुक)",
            r"(doctor\s*(?:ko|se|ni)\s*dikha|doctor\s*dekhna|doctor.*milna)",
            r"(doctor.*(?:book|see|visit|meet|consult))",
            r"((?:book|see|visit|meet|consult).*doctor)",
        ],
        "intent": "book_appointment"
    },
    # Find hospital keywords
    {
        "patterns": [
            r"(hospital|clinic|find\s*care|nearby|aspatal|aspataal|davakhana|aasupatri|dispensary|ఆసుపత్రి|క్లినిక్|దగ్గరలో|ఎక్కడ|अस्पताल|क्लीनिक|आसपास|कहाँ)",
            r"((?:find|search|near|closest|nearest).*(?:hospital|clinic|care|doctor))",
            r"((?:hospital|clinic).*(?:find|search|near|closest|nearest|kahan|kidhar|ekkada))",
        ],
        "intent": "find_hospital"
    },
    # Medicine reminder keywords
    {
        "patterns": [
            r"(reminder|medicine|pill\b|tablet|dawa|dawai|goli|mandu|maathra|మందులు|మాత్రలు|రిమైండర్|గుర్తు|दवा|गोली|रिमाइंडर|याद)",
            r"(remind.*(?:medicine|pill|tablet|dawa))",
        ],
        "intent": "medicine_reminder"
    },
    # View records keywords
    {
        "patterns": [
            r"(record|report|blood\s*test|lab\b|prescription|x[\s-]?ray|scan\b|medical\s*history|రికార్డులు|రిపోర్టులు|పరీక్ష|చరిత్ర|రికార్డ్|रिपोर्ट|जांच|इतिहास|रिकॉर्ड)",
            r"((?:show|view|see|open|check|my).*(?:record|report|test|prescription|document))",
        ],
        "intent": "view_records"
    },
    # Emergency keywords
    {
        "patterns": [
            r"(emergency|ambulance|911|112|urgent|sos|help\s*me|bachao|madad|ఎమర్జెన్సీ|ఆంబులెన్స్|సహాయం|అత్యవసర|आपातकाल|एम्बुलेंस|मदद|बचाओ)",
            r"(accident|heart\s*attack|bleeding|stroke|suicide|breath|chest\s*pain|unconscious|high\s*intensity|high|severe|ప్రమాదం|గుండెపోటు|రక్తస్రావం|పక్షవాతం|ఆత్మహత్య|ఊపిరి|శ్వాస|ఛాతీ\s*నొప్పి|అపస్మారక|తీవ్రమైన|दुर्घटना|एक्सीडेंट|दिल\s*का\s*दौरा|हार्ट\s*अटैक|खून\s*बह\s*रहा|रक्तस्राव|लकवा|आत्महत्या|सांस|साँस|सीने\s*में\s*दर्द|छाती\s*में\s*दर्द|बेहोश|गंभीर|तेज)"
        ],
        "intent": "emergency"
    },
    # Navigation: Home/Dashboard
    {
        "patterns": [
            r"(\bhome\b|dashboard|main\s*page|go\s*(?:to\s*)?home|ghar|హోమ్|ఇల్లు|డాష్‌బోర్డ్|होम|घर|डैशबोर्ड)",
        ],
        "intent": "navigate_home"
    },
    # Navigation: Profile
    {
        "patterns": [
            r"(profile|my\s*account|setting|mera\s*(?:profile|account)|ప్రొఫైల్|అకౌంట్|ఖాతా|प्रोफाइल|अकाउंट|खाता)",
        ],
        "intent": "navigate_profile"
    },
    # Navigation: Login
    {
        "patterns": [
            r"(login|sign\s*in|log\s*in|లॉगिन|लॉग\s*इन|साइन\s*इन|లాగిన్|సైన్\s*ఇన్)",
        ],
        "intent": "navigate_login"
    },
    # Navigation: Register
    {
        "patterns": [
            r"(register|sign\s*up|create\s*account|रजिस्टर|साइन\s*अप|खाता\s*बना|पंजीकरण|రిజిస్టర్|సైన్\s*అప్|ఖాతా\s*సృష్ట|నమోదు)",
        ],
        "intent": "navigate_register"
    },
    # What is ArogyaMitra
    {
        "patterns": [
            r"(what\s*is\s*arogyamitra|who\s*are\s*you|arogyamitra\s*kya\s*hai|tum\s*kaun\s*ho|arogyamitra\s*ante\s*enti|nuvvu\s*evaru|who\s*are\s*u|what\s*are\s*you)",
            r"(tell\s*me\s*about\s*arogyamitra|arogyamitra\s*ke\s*bare\s*mein\s*batao|arogyamitra\s*gurunchi\s*cheppu)",
        ],
        "intent": "what_is_arogyamitra"
    },
]

SPECIALTY_KEYWORDS = {
    "Gynecology": ['(pregnan|gyn|obstetric|mahila|garbh|stri|lady\\s*doctor|delivery|women|periods|menstr|ప్రెగ్న|గర్భ|మహిళ|రుతు|प्रेगन|गर्भ|महिला|स्त्री)'],
    "Orthopedics": ['(bone|fracture|joint|knee|leg\\b|arm\\b|ortho|haddi|pair\\b|toot|kalu|eluka|sprain|ఎముక|కీళ్లు|కాలు|విరిగిన|हड्डी|पैर|जोड़|फ्रैक्चर)'],
    "Cardiology": ['(heart|chest\\s*pain|cardio|dil\\b|hriday|seena|blood\\s*pressure|\\bbp\\b|గుండె|ఛాతి|బీపీ|दिल|हृदय|सीने|छाती|बीपी)'],
    "Pediatrics": ['(child|baby|kid\\b|bachcha|infant|bacha|pillal|pediatr|పిల్ల|బిడ్డ|బాబు|పాప|बच्च|शिशु|बाल)'],
    "Ophthalmology": ['(eye|vision|blind|aankhon|aankh|nayan|kannu|ophthal|cataract|spectacle|glass|కన్ను|కళ్లు|చూపు|దృష్టి|కళ్లద్దాలు|आंख|नेत्र|दृष्टि|चश्मा)'],
    "Dermatology": ['(skin|rash|allergy|itching|khujli|charma|derma|pimple|acne|చర్మ|దురద|మచ్చ|త్వచ|खुजली|चर्म|दाने|मुंहासे)'],
    "ENT": ['(\\bear\\b|nose|throat|sinus|\\bent\\b|kaan|naak|gala|చెవి|ముక్కు|గొంతు|ఈఎన్టీ|कान|नाक|गला)'],
    "General Medicine": ['(fever|cold\\b|cough|headache|stomach|pain\\b|bukhar|dard|pet\\b|sar\\b|noppi|jvaram|vomit|diarr|జ్వరం|జలుబు|దగ్గు|నొప్పి|కడుపు|తల|వాంతులు|बुखार|सर्दी|खांसी|दर्द|पेट|सिर|उल्टी)'],
    "Neurology": ['(brain|nerve|neuro|migraine|seizure|dimag|paralysis|మెదడు|నరం|మూర్చ|పక్షవాతం|दिमाग|नसों|मिर्गी|लकवा)'],
    "Pulmonology": ['(breath|lung|asthma|resp|cough|huff|saans|svaas|phephde|ఊపిరి|శ్వాస|దగ్గు|सांस|फेफड़े)'],
    "Gastroenterology": ['(stomach|abdom|gastro|liver|digest|pet\\s*dard|kadupu|jeerna|kadupu\\s*noppi|पेट|पाचन|लीवर)'],
    "Dentistry": ['(tooth|teeth|dental|dentist|dant|pallu|panti|దంత|పన్ను|పళ్ళు|दांत|दंत)'],
    "Urology": ['(urin|bladder|prostate|uro|mutra|peshab|మూత్ర|మూత్రపిండ|पेशाब|मूत्र)'],
    "Nephrology": ['(kidney|renal|nephro|gurda|kidneelu|కిడ్నీ|గుर्दा)'],
    "Endocrinology": ['(diabet|sugar|thyroid|endo|మధుమేహం|షుగర్|థైరాయిడ్|मधुमेह|शुगर|थायराइड)'],
    "Psychiatry": ['(mental|psych|depress|anxiety|stress|manasika|dimaghi|మానసిక|డిప్రెషన్|मानसिक|तनाव|डिप्रेशन)'],
}


HIGH_RISK_SYMPTOMS = [
    r"severe breathing difficulty", r"unconscious", 
    r"severe bleeding", r"stroke", r"seizure", r"allergic reaction", 
    r"serious trauma", r"poisoning"
]

SYMPTOM_ROUTING = [
    {
        "patterns": [
            r"(chest pain|heart pain|palpitations|irregular heartbeat|high BP|low BP|dizziness with heart symptoms|swelling of legs|heart checkup|cardiac checkup)",
            r"(सीने में दर्द|दिल में दर्द|घबराहट|अनियमित धड़कन|हाई बीपी|लो बीपी|चक्कर|पैरों में सूजन|हृदय जांच|दिल की जांच)",
            r"(ఛాతీ నొప్పి|గుండె నొప్పి|గుండె దడ|క్రమరహిత గుండెచప్పుడు|హై బీపీ|లో బీపీ|కళ్లు తిరగడం|కాళ్ళ వాపు|గుండె పరీక్ష)",
        ],
        "route": {
            "symptom": "cardiology_problem", "specialty": "Cardiology", "care_type": "emergency", "priority": "high"
        }
    },
    {
        "patterns": [
            r"(breathing difficulty|shortness of breath|asthma|wheezing|persistent cough|chest congestion|breathing while sleeping|lung problem|respiratory infection)",
            r"(सांस लेने में दिक्कत|सांस फूलना|अस्थमा|दमा|लगातार खांसी|सीने में जकड़न|सोते समय सांस लेने में तकलीफ|फेफड़ों की समस्या|श्वसन संक्रमण)",
            r"(శ్వాస తీసుకోవడంలో ఇబ్బంది|ఆయాసం|ఆస్తమా|ఉబ్బసం|ఎడతెగని దగ్గు|ఛాతీలో రొంప|నిద్రలో శ్వాస సమస్య|ఊపిరితిత్తుల సమస్య|శ్వాసకోశ ఇన్ఫెక్షన్)",
        ],
        "route": {
            "symptom": "pulmonology_problem", "specialty": "Pulmonology", "care_type": "emergency", "priority": "high"
        }
    },
    {
        "patterns": [
            r"(migraine|severe headache|seizure|dizziness|numbness|tingling|weakness|memory problem|tremors|paralysis symptoms)",
            r"(माइग्रेन|तेज सिरदर्द|दौरे|चक्कर आना|सुन्न होना|झुनझुनी|कमजोरी|याददाश्त की समस्या|कंपकंपी|लकवा के लक्षण)",
            r"(మైగ్రేన్|తీవ్రమైన తలనొప్పి|మూర్చ|కళ్లు తిరగడం|తిమ్మిరి|జలదరింపు|బలహీనత|జ్ఞాపకశక్తి సమస్య|వణుకు|పక్షవాతం లక్షణాలు)",
        ],
        "route": {
            "symptom": "neurology_problem", "specialty": "Neurology", "care_type": "emergency", "priority": "high"
        }
    },
    {
        "patterns": [
            r"(stomach pain|acidity|gastritis|vomiting|diarrhea|constipation|indigestion|bloating|abdominal pain|liver problem)",
            r"(पेट दर्द|एसिडिटी|गैस|उल्टी|दस्त|कब्ज|अपच|पेट फूलना|पेट में दर्द|लीवर की समस्या)",
            r"(కడుపు నొప్పి|ఎసిడిటీ|గ్యాస్ట్రిక్|వాంతులు|విరేచనాలు|మలబద్ధకం|అజీర్ణం|కడుపు ఉబ్బరం|కాలేయ సమస్య)",
        ],
        "route": {
            "symptom": "gastroenterology_problem", "specialty": "Gastroenterology", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(knee pain|back pain|neck pain|shoulder pain|joint pain|bone pain|fracture|sprain|muscle pain|arthritis)",
            r"(घुटने का दर्द|कमर दर्द|गर्दन दर्द|कंधे का दर्द|जोड़ों का दर्द|हड्डी का दर्द|फ्रैक्चर|मोच|मांसपेशियों में दर्द|गठिया)",
            r"(మోకాలి నొప్పి|నడుము నొప్పి|మెడ నొప్పి|భుజం నొప్పి|కీళ్ల నొప్పి|ఎముకల నొప్పి|ఫ్రాక్చర్|బెణుకు|కండరాల నొప్పి|ఆర్థరైటిస్)",
        ],
        "route": {
            "symptom": "orthopedics_problem", "specialty": "Orthopedics", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(skin rash|itching|acne|pimples|skin infection|hair loss|dandruff|allergy rash|eczema-like symptoms|swelling of skin)",
            r"(त्वचा पर दाने|खुजली|मुहांसे|त्वचा संक्रमण|बालों का झड़ना|डैंड्रफ|एलर्जी|एक्जिमा|त्वचा की सूजन)",
            r"(చర్మంపై దద్దుర్లు|దురద|మొటిమలు|చర్మ ఇన్ఫెక్షన్|జుట్టు రాలడం|చుండ్రు|ఎలర్జీ|తామర లక్షణాలు|చర్మం వాపు)",
        ],
        "route": {
            "symptom": "dermatology_problem", "specialty": "Dermatology", "care_type": "regular", "priority": "low"
        }
    },
    {
        "patterns": [
            r"(eye pain|red eye|blurred vision|poor eyesight|cataract concern|eye infection|watery eyes|itchy eyes|vision loss|eye injury)",
            r"(आंख में दर्द|लाल आंखें|धुंधला दिखाई देना|कमजोर नजर|मोतियाबिंद|आंख का संक्रमण|आंखों से पानी आना|आंखों में खुजली|दृष्टि कम होना|आंख में चोट)",
            r"(కంటి నొప్పి|ఎర్రటి కన్ను|మసక చూపు|దృష్టి లోపం|కంటి శుక్లం|కంటి ఇన్ఫెక్షన్|కళ్లలో నీరు రావడం|కళ్ల దురద|చూపు మందగించడం|కంటి గాయం)",
        ],
        "route": {
            "symptom": "ophthalmology_problem", "specialty": "Ophthalmology", "care_type": "regular", "priority": "low"
        }
    },
    {
        "patterns": [
            r"(ear pain|hearing problem|ringing in ears|sore throat|throat infection|sinus problem|blocked nose|nose bleeding|tonsil problem|voice problem)",
            r"(कान में दर्द|सुनने की समस्या|कान बजना|गले में खराश|गले का संक्रमण|साइनस|बंद नाक|नाक से खून आना|टॉन्सिल|आवाज की समस्या)",
            r"(చెవి నొప్పి|వినికిడి సమస్య|చెవిలో మోత|గొంతు నొప్పి|గొంతు ఇన్ఫెక్షన్|సైనస్ సమస్య|ముక్కు దిబ్బడ|ముక్కు నుండి రక్తం రావడం|టాన్సిల్ సమస్య|గొంతు బొంగురుపోవడం)",
        ],
        "route": {
            "symptom": "ent_problem", "specialty": "ENT", "care_type": "regular", "priority": "low"
        }
    },
    {
        "patterns": [
            r"(tooth pain|toothache|gum pain|swollen gums|broken tooth|tooth infection|bleeding gums|wisdom tooth|dental cleaning|cavity)",
            r"(दांत में दर्द|मसूड़ों में दर्द|सूजे हुए मसूड़े|टूटा हुआ दांत|दांत का संक्रमण|मसूड़ों से खून आना|अक्ल दाढ़|दांतों की सफाई|कैविटी)",
            r"(పంటి నొప్పి|చిగుళ్ళ నొప్పి|చిగుళ్ళ వాపు|విరిగిన పన్ను|పంటి ఇన్ఫెక్షన్|చిగుళ్ల నుండి రక్తం రావడం|జ్ఞాన దంతం|దంతాల శుభ్రత|పిప్పి పన్ను)",
        ],
        "route": {
            "symptom": "dentistry_problem", "specialty": "Dentistry", "care_type": "regular", "priority": "low"
        }
    },
    {
        "patterns": [
            r"(pregnancy|pregnancy checkup|gynecologist|menstrual problems|irregular periods|period pain|pregnancy bleeding|pregnancy pain|maternity care|prenatal checkup|postpartum care)",
            r"(गर्भावस्था|गर्भावस्था की जांच|स्त्री रोग विशेषज्ञ|मासिक धर्म की समस्या|अनियमित पीरियड्स|पीरियड्स का दर्द|गर्भावस्था में खून आना|गर्भावस्था में दर्द|मातृत्व देखभाल|प्रसव पूर्व जांच|प्रसवोत्तर देखभाल)",
            r"(గర్భధారణ|గర్భధారణ పరీక్ష|గైనకాలజిస్ట్|నెలసరి సమస్యలు|సక్రమంగా లేని రుతుక్రమం|నెలసరి నొప్పి|గర్భధారణ సమయంలో రక్తస్రావం|గర్భధారణ నొప్పి|ప్రసూతి సంరక్షణ|ప్రసవానంతర సంరక్షణ)",
        ],
        "route": {
            "symptom": "gynecology_problem", "specialty": "Gynecology", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(child fever|child cough|child vomiting|child diarrhea|baby problem|newborn care|vaccination|child stomach pain|pediatrician|child emergency)",
            r"(बच्चे को बुखार|बच्चे को खांसी|बच्चे को उल्टी|बच्चे को दस्त|बच्चे की समस्या|नवजात शिशु की देखभाल|टीकाकरण|बच्चे के पेट में दर्द|बच्चों का डॉक्टर|बच्चों का आपातकाल)",
            r"(బిడ్డకు జ్వరం|పిల్లలకు దగ్గు|పిల్లలకు వాంతులు|పిల్లలకు విరేచనాలు|శిశువు సమస్య|నవజాత శిశు సంరక్షణ|టీకాలు|పిల్లల కడుపు నొప్పి|పిల్లల డాక్టర్|పిల్లల అత్యవసర పరిస్థితి)",
        ],
        "route": {
            "symptom": "pediatrics_problem", "specialty": "Pediatrics", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(urinary pain|burning urination|frequent urination|blood in urine|kidney stone|bladder problem|prostate problem|urinary infection|difficulty urinating)",
            r"(पेशाब में दर्द|पेशाब में जलन|बार-बार पेशाब आना|पेशाब में खून|गुर्दे की पथरी|मूत्राशय की समस्या|प्रोस्टेट की समस्या|मूत्र संक्रमण|पेशाब करने में कठिनाई)",
            r"(మూత్ర విసర్జనలో నొప్పి|మూత్రంలో మంట|తరచుగా మూత్ర విసర్జన|మూత్రంలో రక్తం|కిడ్నీలో రాయి|మూత్రాశయ సమస్య|ప్రోస్టేట్ సమస్య|మూత్ర మార్గ ఇన్ఫెక్షన్|మూత్ర విసర్జనలో ఇబ్బంది)",
        ],
        "route": {
            "symptom": "urology_problem", "specialty": "Urology", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(kidney problem|kidney disease|kidney swelling|dialysis|kidney checkup|abnormal kidney test)",
            r"(किडनी की समस्या|किडनी की बीमारी|किडनी में सूजन|डायलिसिस|किडनी की जांच|असामान्य किडनी टेस्ट)",
            r"(కిడ్నీ సమస్య|కిడ్నీ వ్యాధి|కిడ్నీ వాపు|డయాలసిస్|కిడ్నీ పరీక్ష|అసాధారణ కిడ్నీ పరీక్ష)",
        ],
        "route": {
            "symptom": "nephrology_problem", "specialty": "Nephrology", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(diabetes|high sugar|low sugar|thyroid|thyroid swelling|hormonal problem|insulin consultation|diabetes checkup)",
            r"(मधुमेह|हाई शुगर|लो शुगर|थायराइड|थायराइड में सूजन|हार्मोनल समस्या|इंसुलिन परामर्श|मधुमेह जांच)",
            r"(మధుమేహం|అధిక షుగర్|తక్కువ షుగర్|థైరాయిడ్|థైరాయిడ్ వాపు|హార్మోన్ల సమస్య|ఇన్సులిన్ సంప్రదింపులు|షుగర్ పరీక్ష)",
        ],
        "route": {
            "symptom": "endocrinology_problem", "specialty": "Endocrinology", "care_type": "regular", "priority": "medium"
        }
    },
    {
        "patterns": [
            r"(anxiety|panic|depression|sleep problem|stress|emotional problems|addiction help|mental health consultation|psychiatrist|psychologist)",
            r"(चिंता|घबराहट|अवसाद|नींद की समस्या|तनाव|भावनात्मक समस्या|नशा मुक्ति|मानसिक स्वास्थ्य परामर्श|मनोचिकित्सक|मनोवैज्ञानिक)",
            r"(ఆందోళన|భయాందోళన|డిప్రెషన్|నిద్ర సమస్య|ఒత్తిడి|భావోద్వేగ సమస్యలు|వ్యసన విముక్తి|మానసిక ఆరోగ్య సంప్రదింపులు|సైకియాట్రిస్ట్|సైకాలజిస్ట్)",
        ],
        "route": {
            "symptom": "psychiatry_problem", "specialty": "Psychiatry", "care_type": "regular", "priority": "medium"
        }
    },
]

def keyword_route(text: str) -> dict:
    """Fast, deterministic keyword-based intent routing."""
    text_lower = text.lower().strip()
    
    # Pre-detect specialty
    detected_specialty = "None"
    for specialty, patterns in SPECIALTY_KEYWORDS.items():
        for pattern in patterns:
            if re.search(pattern, text_lower, re.IGNORECASE):
                detected_specialty = specialty
                break
        if detected_specialty != "None":
            break

    # 0.05 Check for explicit symptom assessment requests
    assessment_requests = [
        r"(what|why)(.*)(causing|have|experiencing)",
        r"(check|assess)(.*)symptoms",
        r"i don't feel well", r"i am not feeling well", r"what could it be",
        r"(क्या कारण है|क्यों हो रहा है|मेरे लक्षण|मुझे अच्छा नहीं लग रहा)",
        r"(ఎందుకు వస్తోంది|కారణం ఏంటి|నా లక్షణాలు|నాకు బాగా లేదు)"
    ]
    for pattern in assessment_requests:
        if re.search(pattern, text_lower, re.IGNORECASE):
            return {
                "intent": "symptom_assessment",
                "specialty": detected_specialty if detected_specialty != "None" else "General Medicine",
                "urgency": "LOW",
                "action": "NAVIGATE_SYMPTOM_ASSESSMENT"
            }

    # 0.1 Check structured symptom routing first
    for route_item in SYMPTOM_ROUTING:
        for pattern in route_item["patterns"]:
            if re.search(pattern, text_lower, re.IGNORECASE):
                return {
                    "intent": "find_nearby_care",
                    "symptom": route_item["route"]["symptom"],
                    "specialty": route_item["route"]["specialty"],
                    "care_type": route_item["route"]["care_type"],
                    "urgency": route_item["route"]["priority"].upper(),
                    "priority": route_item["route"]["priority"],
                    "action": "NAVIGATE_FIND_CARE"
                }

    # 0.2 Deterministic Safety / Emergency Rule Engine (Fallback for unstructured high risk)
    for high_risk in HIGH_RISK_SYMPTOMS:
        if re.search(high_risk, text_lower):
            # Force emergency mode but keep detected specialty if relevant
            return {
                "intent": "emergency",
                "specialty": detected_specialty if detected_specialty != "None" else "Emergency Medicine",
                "urgency": "HIGH",
                "action": "FIND_EMERGENCY_FACILITY"
            }
    
    # 0.5 Explicit exceptions for negations (e.g. "don't have account" means register)
    register_negations = [r"don't\s*have\s*(?:an\s*)?account", r"do\s*not\s*have\s*(?:an\s*)?account", r"no\s*account", r"naya\s*account", r"new\s*account", r"kotha\s*account", r"खाता\s*नहीं", r"ఖాతా\s*లేదు"]
    for reg_neg in register_negations:
        if re.search(reg_neg, text_lower):
            return {
                "intent": "navigate_register",
                "specialty": "None",
                "urgency": "LOW",
                "action": "NAVIGATE"
            }
            
    login_negations = [r"don't\s*know.*log\s*in", r"can't\s*log\s*in", r"not\s*able.*log\s*in", r"लॉगिन.*नहीं", r"లాగిన్.*లేదు", r"లాగిన్.*కావడం\s*లేదు"]
    for log_neg in login_negations:
        if re.search(log_neg, text_lower):
            return {
                "intent": "navigate_login",
                "specialty": "None",
                "urgency": "LOW",
                "action": "NAVIGATE"
            }

    # If the text contains strong negations, skip fast routing and let the LLM handle the nuance
    negations = [
        r"\bdon't\b", r"\bdo not\b", r"\bnot\b", r"\bnever\b", r"\bno\b",
        r"नहीं", r"ना\b", r"मत",
        r"వద్దు", r"లేదు", r"కాదు", r"అక్కర్లేదు", r"వద్దని", r"ఇష్టం\s*లేదు"
    ]
    if any(re.search(neg, text_lower) for neg in negations):
        return {"intent": None, "specialty": "None"}
    
    # Detect intent
    detected_intent = None
    for rule in KEYWORD_RULES:
        for pattern in rule["patterns"]:
            if re.search(pattern, text_lower, re.IGNORECASE):
                detected_intent = rule["intent"]
                break
        if detected_intent:
            break
    
    # Specialty is already detected at the top of the function
    
    # If we detected a specialty but no intent, check for appointment keywords
    if detected_specialty != "None" and detected_intent is None:
        appointment_keywords = [r"appointment", r"book", r"schedule", r"अपॉइंटमेंट", r"बुकिंग", r"అపాయింట్‌మెంట్", r"బుక్"]
        wants_appointment = any(re.search(kw, text_lower, re.IGNORECASE) for kw in appointment_keywords)
        
        if wants_appointment:
            detected_intent = "book_appointment"
            return {
                "intent": detected_intent,
                "specialty": detected_specialty,
                "urgency": "LOW",
                "action": "NAVIGATE"
            }
        else:
            return {
                "intent": "find_nearby_care",
                "symptom": "None",
                "specialty": detected_specialty,
                "care_type": "regular",
                "urgency": "LOW",
                "priority": "low",
                "action": "NAVIGATE_FIND_CARE"
            }
            
    return {
        "intent": detected_intent,
        "specialty": detected_specialty,
        "urgency": "LOW",
        "action": "FIND_FACILITY" if detected_intent == "find_hospital" else "NAVIGATE"
    }


def extract_time(text: str) -> Optional[str]:
    """Extract time from voice text like '11am', '3:30 pm', '11:00', 'at 2 pm'."""
    text_lower = text.lower()
    
    # Match patterns like: 11:00 am, 3:30pm, 11 am, 2pm, at 11
    patterns = [
        r'(\d{1,2})\s*:\s*(\d{2})\s*(am|pm|a\.?m|p\.?m)',   # 11:00 am
        r'(\d{1,2})\s*:\s*(\d{2})',                           # 11:00
        r'(\d{1,2})\s*(am|pm|a\.?m|p\.?m)',                   # 11am, 3 pm
    ]
    
    for pattern in patterns:
        match = re.search(pattern, text_lower)
        if match:
            groups = match.groups()
            if len(groups) == 3:  # hour:min am/pm
                hour, minute, period = int(groups[0]), groups[1], groups[2]
                if 'p' in period and hour != 12:
                    hour += 12
                elif 'a' in period and hour == 12:
                    hour = 0
                return f"{hour:02d}:{minute}"
            elif len(groups) == 2:
                if groups[1].isdigit():  # hour:min (no am/pm)
                    return f"{int(groups[0]):02d}:{groups[1]}"
                else:  # hour + am/pm
                    hour = int(groups[0])
                    period = groups[1]
                    if 'p' in period and hour != 12:
                        hour += 12
                    elif 'a' in period and hour == 12:
                        hour = 0
                    return f"{hour:02d}:00"
    return None


def extract_doctor_name(text: str) -> Optional[str]:
    """Extract doctor name from voice text like 'with dr sharma', 'doctor kumar', 'Dr. Reddy'."""
    text_lower = text.lower()
    
    patterns = [
        r'(?:with|by)?\s*(?:dr\.?|doctor)\s+([a-zA-Z]+)',    # dr sharma, doctor kumar
        r'([a-zA-Z]+)\s+(?:dr\.?|doctor)',                    # sharma doctor
    ]
    
    for pattern in patterns:
        match = re.search(pattern, text_lower)
        if match:
            name = match.group(1).strip()
            # Filter out common non-name words
            skip_words = {'a', 'an', 'the', 'to', 'for', 'at', 'and', 'or', 'my', 'me', 'ni', 'ko', 'se', 'ka', 'ki', 'ke'}
            if name and name not in skip_words and len(name) > 1:
                return name.capitalize()
    return None


def extract_date(text: str) -> Optional[str]:
    """Extract date from voice text like 'tomorrow', 'next monday', 'august 30', '30th september', 'on 5th'."""
    text_lower = text.lower()
    today = datetime.now()
    
    # Relative dates
    if 'today' in text_lower:
        return today.strftime('%Y-%m-%d')
    if 'tomorrow' in text_lower:
        return (today + timedelta(days=1)).strftime('%Y-%m-%d')
    if 'day after tomorrow' in text_lower:
        return (today + timedelta(days=2)).strftime('%Y-%m-%d')
    
    # Next weekday
    weekdays = {'monday': 0, 'tuesday': 1, 'wednesday': 2, 'thursday': 3, 'friday': 4, 'saturday': 5, 'sunday': 6}
    for day_name, day_num in weekdays.items():
        if day_name in text_lower:
            days_ahead = day_num - today.weekday()
            if days_ahead <= 0:
                days_ahead += 7
            return (today + timedelta(days=days_ahead)).strftime('%Y-%m-%d')
    
    # Month + day: "august 30", "september 5th", "30th august", "30 august"
    months = {'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6,
              'july': 7, 'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12}
    
    for month_name, month_num in months.items():
        # "august 30th" or "august 30"
        match = re.search(rf'{month_name}\s+(\d{{1,2}})(?:st|nd|rd|th)?', text_lower)
        if match:
            day = int(match.group(1))
            year = today.year if month_num >= today.month else today.year + 1
            try:
                return datetime(year, month_num, day).strftime('%Y-%m-%d')
            except ValueError:
                pass
        # "30th august" or "30 august"
        match = re.search(rf'(\d{{1,2}})(?:st|nd|rd|th)?\s+{month_name}', text_lower)
        if match:
            day = int(match.group(1))
            year = today.year if month_num >= today.month else today.year + 1
            try:
                return datetime(year, month_num, day).strftime('%Y-%m-%d')
            except ValueError:
                pass
    
    # Just a date number: "on 5th", "on the 30th"
    match = re.search(r'(?:on\s+(?:the\s+)?)(\d{1,2})(?:st|nd|rd|th)?', text_lower)
    if match:
        day = int(match.group(1))
        # Assume current or next month
        month = today.month
        year = today.year
        if day < today.day:
            month += 1
            if month > 12:
                month = 1
                year += 1
        try:
            return datetime(year, month, day).strftime('%Y-%m-%d')
        except ValueError:
            pass
    
    return None


def _get_llm_client():
    return instructor.from_openai(OpenAI(
        base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1"),
        api_key="ollama",
        timeout=30.0
    ))


class LLMResponse(BaseModel):
    intent: Literal["book_appointment", "find_hospital", "medicine_reminder", "view_records", "emergency", "navigate_home", "navigate_profile", "navigate_login", "navigate_register", "what_is_arogyamitra", "clarify"]
    specialty: str = "None"
    tts_feedback: str = ""
    urgency: str = "LOW"
    action: str = "NAVIGATE"


def _run_llm_inference(formatted_prompt: str) -> LLMResponse:
    client = _get_llm_client()
    return client.chat.completions.create(
        model="qwen2.5:3b",
        response_model=LLMResponse,
        messages=[
            {"role": "system", "content": "You are a healthcare voice assistant. Reply ONLY with valid JSON."},
            {"role": "user", "content": formatted_prompt}
        ]
    )


# TTS feedback templates
TTS_TEMPLATES = {
    "book_appointment": {
        "English": "Opening appointment booking for you.",
        "Hindi": "आपके लिए अपॉइंटमेंट बुकिंग खोल रहा हूँ।",
        "Telugu": "మీ కోసం అపాయింట్‌మెంట్ బుకింగ్ తెరుస్తున్నాను."
    },
    "find_hospital": {
        "English": "Searching for nearby hospitals.",
        "Hindi": "आस-पास के अस्पताल ढूंढ रहा हूँ।",
        "Telugu": "సమీపంలోని ఆసుపత్రులను వెతుకుతున్నాను."
    },
    "medicine_reminder": {
        "English": "Opening your medicine reminders.",
        "Hindi": "आपके दवा अनुस्मारक खोल रहा हूँ।",
        "Telugu": "మీ మందుల రిమైండర్‌లు తెరుస్తున్నాను."
    },
    "view_records": {
        "English": "Opening your health records.",
        "Hindi": "आपके स्वास्थ्य रिकॉर्ड खोल रहा हूँ।",
        "Telugu": "మీ ఆరోగ్య రికార్డులు తెరుస్తున్నాను."
    },
    "emergency": {
        "English": "Opening emergency services.",
        "Hindi": "आपातकालीन सेवाएं खोल रहा हूँ।",
        "Telugu": "అత్యవసర సేవలు తెరుస్తున్నాను."
    },
    "find_nearby_care": {
        "English": "I am finding nearby {specialty} and healthcare facilities.",
        "Hindi": "मैं आस-पास की {specialty} और स्वास्थ्य सुविधाएं ढूंढ रहा हूँ।",
        "Telugu": "నేను సమీపంలోని {specialty} మరియు ఆరోగ్య సంరక్షణ సదుపాయాలను వెతుకుతున్నాను."
    },
    "navigate_home": {
        "English": "Going to home page.",
        "Hindi": "होम पेज पर जा रहा हूँ।",
        "Telugu": "హోమ్ పేజీకి వెళ్తున్నాను."
    },
    "navigate_profile": {
        "English": "Opening your profile.",
        "Hindi": "आपकी प्रोफ़ाइल खोल रहा हूँ।",
        "Telugu": "మీ ప్రొఫైల్ తెరుస్తున్నాను."
    },
    "navigate_login": {
        "English": "Opening login page.",
        "Hindi": "लॉगिन पेज खोल रहा हूँ।",
        "Telugu": "లాగిన్ పేజీ తెరుస్తున్నాను."
    },
    "navigate_register": {
        "English": "Opening registration page.",
        "Hindi": "पंजीकरण पेज खोल रहा हूँ।",
        "Telugu": "నమోదు పేజీ తెరుస్తున్నాను."
    },
    "clarify": {
        "English": "I didn't understand. Please try again.",
        "Hindi": "मुझे समझ नहीं आया। कृपया फिर से बोलें।",
        "Telugu": "నాకు అర్థం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి."
    },
    "what_is_arogyamitra": {
        "English": "Hello. I am ArogyaMitra, your healthcare assistant. I can help you find nearby hospitals and doctors, book appointments, manage health reminders, and guide you to the right healthcare facility.",
        "Hindi": "नमस्ते। मैं आरोग्यमित्र हूँ, आपका स्वास्थ्य सहायक। मैं आपको आस-पास के अस्पताल और डॉक्टर ढूंढने, अपॉइंटमेंट बुक करने, दवाई रिमाइंडर सेट करने और सही स्वास्थ्य सेवा तक पहुँचाने में मदद कर सकता हूँ।",
        "Telugu": "నమస్తే. నేను ఆరోగ్యమిత్ర, మీ ఆరోగ్య సహాయకుడిని. సమీపంలోని ఆసుపత్రులు మరియు డాక్టర్లను కనుగొనడం, అపాయింట్‌మెంట్లు బుక్ చేయడం, మందుల రిమైండర్లు సెట్ చేయడం మరియు సరైన ఆరోగ్య సంరక్షణకు మిమ్మల్ని మార్గనిర్దేశం చేయడంలో నేను మీకు సహాయపడగలను."
    }
}

SPECIALTY_TTS = {
    "English": "Looking for {specialty} doctors.",
    "Hindi": "{specialty} के डॉक्टर ढूंढ रहा हूँ।",
    "Telugu": "{specialty} డాక్టర్లను వెతుకుతున్నాను."
}


def get_tts_feedback(intent: str, specialty: str, language: str, priority: str = "low") -> str:
    """Generate localized TTS feedback."""
    if intent in TTS_TEMPLATES and language in TTS_TEMPLATES[intent]:
        base = TTS_TEMPLATES[intent][language]
        if intent == "find_nearby_care":
            if priority == "high":
                if language == "Telugu":
                    return "ఛాతీ నొప్పికి తక్షణ వైద్య సహాయం అవసరం కావచ్చు. నేను ఇప్పుడు సమీపంలోని అత్యవసర మరియు కార్డియాక్ కేర్ సదుపాయాలను చూపుతున్నాను."
                elif language == "Hindi":
                    return "सीने में दर्द के लिए तत्काल चिकित्सा ध्यान देने की आवश्यकता हो सकती है। मैं अभी आस-पास की आपातकालीन और हृदय देखभाल सुविधाएं दिखा रहा हूँ।"
                else:
                    return "Chest pain can require urgent medical attention. I'm showing nearby emergency and cardiac-care facilities now."
            else:
                return base.format(specialty=specialty if specialty != 'None' else 'care')
                
        if specialty != "None" and intent == "book_appointment":
            base = SPECIALTY_TTS.get(language, SPECIALTY_TTS["English"]).format(specialty=specialty)
        return base
    return TTS_TEMPLATES.get("clarify", {}).get(language, "Please try again.")


@router.post("/api/v1/voice/parse")
async def process_voice_command(request: VoiceRequest):
    text = request.user_text.strip()
    lang = request.selected_language
    
    if not text:
        raise HTTPException(status_code=400, detail="Empty voice input")
    
    # Step 1: Try fast keyword-based routing first
    kw_result = keyword_route(text)
    
    if kw_result["intent"]:
        intent = kw_result["intent"]
        specialty = kw_result["specialty"]
        tts = get_tts_feedback(intent, specialty, lang, kw_result.get("priority", "low"))
        ext_time = extract_time(text)
        ext_date = extract_date(text)
        ext_doctor = extract_doctor_name(text)
        
        logger.info(f"[KEYWORD] '{text}' → intent={intent}, specialty={specialty}, time={ext_time}, date={ext_date}, doctor={ext_doctor}")
        
        return NavigationCommand(
            intent=intent,
            specialty=specialty,
            tts_feedback=tts,
            extracted_date=ext_date,
            extracted_time=ext_time,
            extracted_doctor_name=ext_doctor,
            transcript=text,
            urgency=kw_result.get("urgency", "LOW"),
            action=kw_result.get("action", "NAVIGATE"),
            symptom=kw_result.get("symptom"),
            priority=kw_result.get("priority"),
            care_type=kw_result.get("care_type")
        ).model_dump()
    
    # Step 2: Fall back to LLM for ambiguous inputs
    try:
        formatted_prompt = SYSTEM_PROMPT.format(
            selected_language=lang,
            user_input=text
        )
        llm_response = await asyncio.to_thread(_run_llm_inference, formatted_prompt)
        
        intent = llm_response.intent
        specialty = llm_response.specialty if llm_response.specialty else "None"
        tts = llm_response.tts_feedback or get_tts_feedback(intent, specialty, lang, "low")
        
        logger.info(f"[LLM] '{text}' → intent={intent}, specialty={specialty}")
        
        return NavigationCommand(
            intent=intent,
            specialty=specialty,
            tts_feedback=tts,
            transcript=text,
            urgency=llm_response.urgency,
            action=llm_response.action
        ).model_dump()
    except Exception as e:
        logger.error(f"LLM fallback failed: {e}")
        # Last resort: return clarify
        return NavigationCommand(
            intent="clarify",
            specialty="None",
            tts_feedback=get_tts_feedback("clarify", "None", lang),
            transcript=text
        ).model_dump()
