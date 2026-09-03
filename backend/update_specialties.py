specialty_keywords = {
    "Gynecology": [r"(pregnan|gyn|obstetric|mahila|garbh|stri|lady\s*doctor|delivery|women|periods|menstr|ప్రెగ్న|గర్భ|మహిళ|రుతు|प्रेगन|गर्भ|महिला|स्त्री)"],
    "Orthopedics": [r"(bone|fracture|joint|knee|leg\b|arm\b|ortho|haddi|pair\b|toot|kalu|eluka|sprain|ఎముక|కీళ్లు|కాలు|విరిగిన|हड्डी|पैर|जोड़|फ्रैक्चर)"],
    "Cardiology": [r"(heart|chest\s*pain|cardio|dil\b|hriday|seena|blood\s*pressure|\bbp\b|గుండె|ఛాతి|బీపీ|दिल|हृदय|सीने|छाती|बीपी)"],
    "Pediatrics": [r"(child|baby|kid\b|bachcha|infant|bacha|pillal|pediatr|పిల్ల|బిడ్డ|బాబు|పాప|बच्च|शिशु|बाल)"],
    "Ophthalmology": [r"(eye|vision|blind|aankhon|aankh|nayan|kannu|ophthal|cataract|spectacle|glass|కన్ను|కళ్లు|చూపు|దృష్టి|కళ్లద్దాలు|आंख|नेत्र|दृष्टि|चश्मा)"],
    "Dermatology": [r"(skin|rash|allergy|itching|khujli|charma|derma|pimple|acne|చర్మ|దురద|మచ్చ|త్వచ|खुजली|चर्म|दाने|मुंहासे)"],
    "ENT": [r"(\bear\b|nose|throat|sinus|\bent\b|kaan|naak|gala|చెవి|ముక్కు|గొంతు|ఈఎన్టీ|कान|नाक|गला)"],
    "General Medicine": [r"(fever|cold\b|cough|headache|stomach|pain\b|bukhar|dard|pet\b|sar\b|noppi|jvaram|vomit|diarr|జ్వరం|జలుబు|దగ్గు|నొప్పి|కడుపు|తల|వాంతులు|बुखार|सर्दी|खांसी|दर्द|पेट|सिर|उल्टी)"],
    "Neurology": [r"(brain|nerve|neuro|migraine|seizure|dimag|paralysis|మెదడు|నరం|మూర్చ|పక్షవాతం|दिमाग|नसों|मिर्गी|लकवा)"],
    "Pulmonology": [r"(breath|lung|asthma|resp|cough|huff|saans|svaas|phephde|ఊపిరి|శ్వాస|దగ్గు|सांस|फेफड़े)"],
    "Gastroenterology": [r"(stomach|abdom|gastro|liver|digest|pet\s*dard|kadupu|jeerna|kadupu\s*noppi|पेट|पाचन|लीवर)"],
    "Dentistry": [r"(tooth|teeth|dental|dentist|dant|pallu|panti|దంత|పన్ను|పళ్ళు|दांत|दंत)"],
    "Urology": [r"(urin|bladder|prostate|uro|mutra|peshab|మూత్ర|మూత్రపిండ|पेशाब|मूत्र)"],
    "Nephrology": [r"(kidney|renal|nephro|gurda|kidneelu|కిడ్నీ|గుर्दा)"],
    "Endocrinology": [r"(diabet|sugar|thyroid|endo|మధుమేహం|షుగర్|థైరాయిడ్|मधुमेह|शुगर|थायराइड)"],
    "Psychiatry": [r"(mental|psych|depress|anxiety|stress|manasika|dimaghi|మానసిక|డిప్రెషన్|मानसिक|तनाव|डिप्रेशन)"]
}

with open('app/routers/voice.py', 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('SPECIALTY_KEYWORDS = {')
end_idx = content.find('HIGH_RISK_SYMPTOMS = [')

if start_idx != -1 and end_idx != -1:
    new_spec = "SPECIALTY_KEYWORDS = {\n"
    for k, v in specialty_keywords.items():
        new_spec += f'    "{k}": {v},\n'
    new_spec += "}\n\n\n"
    
    new_content = content[:start_idx] + new_spec + content[end_idx:]
    with open('app/routers/voice.py', 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("SUCCESS")
else:
    print("FAILED")
