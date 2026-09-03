import json

data = """
Cardiology: chest pain, heart pain, palpitations, irregular heartbeat, high BP, low BP, dizziness with heart symptoms, swelling of legs, heart checkup, cardiac checkup
Hindi: सीने में दर्द, दिल में दर्द, घबराहट, अनियमित धड़कन, हाई बीपी, लो बीपी, चक्कर, पैरों में सूजन, हृदय जांच, दिल की जांच
Telugu: ఛాతీ నొప్పి, గుండె నొప్పి, గుండె దడ, క్రమరహిత గుండెచప్పుడు, హై బీపీ, లో బీపీ, కళ్లు తిరగడం, కాళ్ళ వాపు, గుండె పరీక్ష

Pulmonology: breathing difficulty, shortness of breath, asthma, wheezing, persistent cough, chest congestion, breathing while sleeping, lung problem, respiratory infection
Hindi: सांस लेने में दिक्कत, सांस फूलना, अस्थमा, दमा, लगातार खांसी, सीने में जकड़न, सोते समय सांस लेने में तकलीफ, फेफड़ों की समस्या, श्वसन संक्रमण
Telugu: శ్వాస తీసుకోవడంలో ఇబ్బంది, ఆయాసం, ఆస్తమా, ఉబ్బసం, ఎడతెగని దగ్గు, ఛాతీలో రొంప, నిద్రలో శ్వాస సమస్య, ఊపిరితిత్తుల సమస్య, శ్వాసకోశ ఇన్ఫెక్షన్

Neurology: migraine, severe headache, seizure, dizziness, numbness, tingling, weakness, memory problem, tremors, paralysis symptoms
Hindi: माइग्रेन, तेज सिरदर्द, दौरे, चक्कर आना, सुन्न होना, झुनझुनी, कमजोरी, याददाश्त की समस्या, कंपकंपी, लकवा के लक्षण
Telugu: మైగ్రేన్, తీవ్రమైన తలనొప్పి, మూర్చ, కళ్లు తిరగడం, తిమ్మిరి, జలదరింపు, బలహీనత, జ్ఞాపకశక్తి సమస్య, వణుకు, పక్షవాతం లక్షణాలు

Gastroenterology: stomach pain, acidity, gastritis, vomiting, diarrhea, constipation, indigestion, bloating, abdominal pain, liver problem
Hindi: पेट दर्द, एसिडिटी, गैस, उल्टी, दस्त, कब्ज, अपच, पेट फूलना, पेट में दर्द, लीवर की समस्या
Telugu: కడుపు నొప్పి, ఎసిడిటీ, గ్యాస్ట్రిక్, వాంతులు, విరేచనాలు, మలబద్ధకం, అజీర్ణం, కడుపు ఉబ్బరం, కాలేయ సమస్య

Orthopedics: knee pain, back pain, neck pain, shoulder pain, joint pain, bone pain, fracture, sprain, muscle pain, arthritis
Hindi: घुटने का दर्द, कमर दर्द, गर्दन दर्द, कंधे का दर्द, जोड़ों का दर्द, हड्डी का दर्द, फ्रैक्चर, मोच, मांसपेशियों में दर्द, गठिया
Telugu: మోకాలి నొప్పి, నడుము నొప్పి, మెడ నొప్పి, భుజం నొప్పి, కీళ్ల నొప్పి, ఎముకల నొప్పి, ఫ్రాక్చర్, బెణుకు, కండరాల నొప్పి, ఆర్థరైటిస్

Dermatology: skin rash, itching, acne, pimples, skin infection, hair loss, dandruff, allergy rash, eczema-like symptoms, swelling of skin
Hindi: त्वचा पर दाने, खुजली, मुहांसे, त्वचा संक्रमण, बालों का झड़ना, डैंड्रफ, एलर्जी, एक्जिमा, त्वचा की सूजन
Telugu: చర్మంపై దద్దుర్లు, దురద, మొటిమలు, చర్మ ఇన్ఫెక్షన్, జుట్టు రాలడం, చుండ్రు, ఎలర్జీ, తామర లక్షణాలు, చర్మం వాపు

Ophthalmology: eye pain, red eye, blurred vision, poor eyesight, cataract concern, eye infection, watery eyes, itchy eyes, vision loss, eye injury
Hindi: आंख में दर्द, लाल आंखें, धुंधला दिखाई देना, कमजोर नजर, मोतियाबिंद, आंख का संक्रमण, आंखों से पानी आना, आंखों में खुजली, दृष्टि कम होना, आंख में चोट
Telugu: కంటి నొప్పి, ఎర్రటి కన్ను, మసక చూపు, దృష్టి లోపం, కంటి శుక్లం, కంటి ఇన్ఫెక్షన్, కళ్లలో నీరు రావడం, కళ్ల దురద, చూపు మందగించడం, కంటి గాయం

ENT: ear pain, hearing problem, ringing in ears, sore throat, throat infection, sinus problem, blocked nose, nose bleeding, tonsil problem, voice problem
Hindi: कान में दर्द, सुनने की समस्या, कान बजना, गले में खराश, गले का संक्रमण, साइनस, बंद नाक, नाक से खून आना, टॉन्सिल, आवाज की समस्या
Telugu: చెవి నొప్పి, వినికిడి సమస్య, చెవిలో మోత, గొంతు నొప్పి, గొంతు ఇన్ఫెక్షన్, సైనస్ సమస్య, ముక్కు దిబ్బడ, ముక్కు నుండి రక్తం రావడం, టాన్సిల్ సమస్య, గొంతు బొంగురుపోవడం

Dentistry: tooth pain, toothache, gum pain, swollen gums, broken tooth, tooth infection, bleeding gums, wisdom tooth, dental cleaning, cavity
Hindi: दांत में दर्द, मसूड़ों में दर्द, सूजे हुए मसूड़े, टूटा हुआ दांत, दांत का संक्रमण, मसूड़ों से खून आना, अक्ल दाढ़, दांतों की सफाई, कैविटी
Telugu: పంటి నొప్పి, చిగుళ్ళ నొప్పి, చిగుళ్ళ వాపు, విరిగిన పన్ను, పంటి ఇన్ఫెక్షన్, చిగుళ్ల నుండి రక్తం రావడం, జ్ఞాన దంతం, దంతాల శుభ్రత, పిప్పి పన్ను

Gynecology / Obstetrics: pregnancy, pregnancy checkup, gynecologist, menstrual problems, irregular periods, period pain, pregnancy bleeding, pregnancy pain, maternity care, prenatal checkup, postpartum care
Hindi: गर्भावस्था, गर्भावस्था की जांच, स्त्री रोग विशेषज्ञ, मासिक धर्म की समस्या, अनियमित पीरियड्स, पीरियड्स का दर्द, गर्भावस्था में खून आना, गर्भावस्था में दर्द, मातृत्व देखभाल, प्रसव पूर्व जांच, प्रसवोत्तर देखभाल
Telugu: గర్భధారణ, గర్భధారణ పరీక్ష, గైనకాలజిస్ట్, నెలసరి సమస్యలు, సక్రమంగా లేని రుతుక్రమం, నెలసరి నొప్పి, గర్భధారణ సమయంలో రక్తస్రావం, గర్భధారణ నొప్పి, ప్రసూతి సంరక్షణ, ప్రసవానంతర సంరక్షణ

Pediatrics: child fever, child cough, child vomiting, child diarrhea, baby problem, newborn care, vaccination, child stomach pain, pediatrician, child emergency
Hindi: बच्चे को बुखार, बच्चे को खांसी, बच्चे को उल्टी, बच्चे को दस्त, बच्चे की समस्या, नवजात शिशु की देखभाल, टीकाकरण, बच्चे के पेट में दर्द, बच्चों का डॉक्टर, बच्चों का आपातकाल
Telugu: బిడ్డకు జ్వరం, పిల్లలకు దగ్గు, పిల్లలకు వాంతులు, పిల్లలకు విరేచనాలు, శిశువు సమస్య, నవజాత శిశు సంరక్షణ, టీకాలు, పిల్లల కడుపు నొప్పి, పిల్లల డాక్టర్, పిల్లల అత్యవసర పరిస్థితి

Urology: urinary pain, burning urination, frequent urination, blood in urine, kidney stone, bladder problem, prostate problem, urinary infection, difficulty urinating
Hindi: पेशाब में दर्द, पेशाब में जलन, बार-बार पेशाब आना, पेशाब में खून, गुर्दे की पथरी, मूत्राशय की समस्या, प्रोस्टेट की समस्या, मूत्र संक्रमण, पेशाब करने में कठिनाई
Telugu: మూత్ర విసర్జనలో నొప్పి, మూత్రంలో మంట, తరచుగా మూత్ర విసర్జన, మూత్రంలో రక్తం, కిడ్నీలో రాయి, మూత్రాశయ సమస్య, ప్రోస్టేట్ సమస్య, మూత్ర మార్గ ఇన్ఫెక్షన్, మూత్ర విసర్జనలో ఇబ్బంది

Nephrology: kidney problem, kidney disease, kidney swelling, dialysis, kidney checkup, abnormal kidney test
Hindi: किडनी की समस्या, किडनी की बीमारी, किडनी में सूजन, डायलिसिस, किडनी की जांच, असामान्य किडनी टेस्ट
Telugu: కిడ్నీ సమస్య, కిడ్నీ వ్యాధి, కిడ్నీ వాపు, డయాలసిస్, కిడ్నీ పరీక్ష, అసాధారణ కిడ్నీ పరీక్ష

Endocrinology: diabetes, high sugar, low sugar, thyroid, thyroid swelling, hormonal problem, insulin consultation, diabetes checkup
Hindi: मधुमेह, हाई शुगर, लो शुगर, थायराइड, थायराइड में सूजन, हार्मोनल समस्या, इंसुलिन परामर्श, मधुमेह जांच
Telugu: మధుమేహం, అధిక షుగర్, తక్కువ షుగర్, థైరాయిడ్, థైరాయిడ్ వాపు, హార్మోన్ల సమస్య, ఇన్సులిన్ సంప్రదింపులు, షుగర్ పరీక్ష

Psychiatry / Mental Health: anxiety, panic, depression, sleep problem, stress, emotional problems, addiction help, mental health consultation, psychiatrist, psychologist
Hindi: चिंता, घबराहट, अवसाद, नींद की समस्या, तनाव, भावनात्मक समस्या, नशा मुक्ति, मानसिक स्वास्थ्य परामर्श, मनोचिकित्सक, मनोवैज्ञानिक
Telugu: ఆందోళన, భయాందోళన, డిప్రెషన్, నిద్ర సమస్య, ఒత్తిడి, భావోద్వేగ సమస్యలు, వ్యసన విముక్తి, మానసిక ఆరోగ్య సంప్రదింపులు, సైకియాట్రిస్ట్, సైకాలజిస్ట్
"""

blocks = data.strip().split("\n\n")

symptom_routing = []

for block in blocks:
    lines = block.split("\n")
    if len(lines) < 3: continue
    
    eng_parts = lines[0].split(":", 1)
    spec = eng_parts[0].strip()
    eng = eng_parts[1].strip()
    
    hi = lines[1].replace("Hindi:", "").strip()
    te = lines[2].replace("Telugu:", "").strip()
    
    priority = "medium"
    care_type = "regular"
    if spec in ["Cardiology", "Pulmonology", "Neurology"]:
        priority = "high"
        care_type = "emergency"
    elif spec in ["Dentistry", "Dermatology", "ENT", "Ophthalmology"]:
        priority = "low"
    
    spec = spec.split("/")[0].strip()
    
    eng_re = "(" + eng.replace(", ", "|") + ")"
    hi_re = "(" + hi.replace(", ", "|") + ")"
    te_re = "(" + te.replace(", ", "|") + ")"
    
    symptom_routing.append({
        "patterns": [eng_re, hi_re, te_re],
        "route": {
            "symptom": spec.lower() + "_problem",
            "specialty": spec,
            "care_type": care_type,
            "priority": priority
        }
    })

with open("out.py", "w", encoding="utf-8") as f:
    f.write("SYMPTOM_ROUTING = [\n")
    for r in symptom_routing:
        f.write("    {\n")
        f.write("        \"patterns\": [\n")
        for p in r["patterns"]:
            f.write(f"            r\"{p}\",\n")
        f.write("        ],\n")
        f.write("        \"route\": {\n")
        f.write(f"            \"symptom\": \"{r['route']['symptom']}\", \"specialty\": \"{r['route']['specialty']}\", \"care_type\": \"{r['route']['care_type']}\", \"priority\": \"{r['route']['priority']}\"\n")
        f.write("        }\n")
        f.write("    },\n")
    f.write("]\n")
