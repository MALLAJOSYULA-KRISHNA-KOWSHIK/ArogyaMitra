SYMPTOM_ASSESSMENT_REGISTRY = \
{
    "chest_pain": {
        "specialty": "Cardiology",
        "care_type": "emergency",
        "default_priority": "high",
        "possible_categories": [
            "Heart-related causes (e.g., angina, heart attack)",
            "Musculoskeletal causes (e.g., muscle strain)",
            "Digestive causes (e.g., acid reflux)",
            "Respiratory causes"
        ],
        "emergency_signs": [
            "Pain spreading to arm/jaw/back",
            "Severe shortness of breath",
            "Unusual sweating",
            "Dizziness or fainting",
            "Sudden onset of crushing pain"
        ]
    },
    "breathing_difficulty": {
        "specialty": "Pulmonology",
        "care_type": "emergency",
        "default_priority": "high",
        "possible_categories": [
            "Asthma or COPD exacerbation",
            "Respiratory infection (e.g., pneumonia, bronchitis)",
            "Heart-related issues",
            "Allergic reaction"
        ],
        "emergency_signs": [
            "Blue/gray lips or face",
            "Inability to speak in full sentences",
            "Severe gasping for air",
            "Chest pain accompanying breathlessness"
        ]
    },
    "fever": {
        "specialty": "General Medicine",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Viral illness (e.g., flu, common cold)",
            "Bacterial infection",
            "Inflammatory conditions",
            "Dehydration"
        ],
        "emergency_signs": [
            "Temperature above 104F (40C)",
            "Severe headache or neck stiffness",
            "Difficulty breathing",
            "Confusion or extreme lethargy",
            "Seizures"
        ]
    },
    "cough": {
        "specialty": "Pulmonology",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Viral respiratory infection",
            "Allergies or postnasal drip",
            "Asthma",
            "Bronchitis or pneumonia"
        ],
        "emergency_signs": [
            "Coughing up blood",
            "Severe breathing difficulty",
            "High prolonged fever",
            "Chest pain when coughing"
        ]
    },
    "headache": {
        "specialty": "Neurology",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Tension headache",
            "Migraine",
            "Sinus headache",
            "Dehydration or stress"
        ],
        "emergency_signs": [
            "Sudden, severe 'thunderclap' headache",
            "Accompanying weakness or numbness",
            "Difficulty speaking or vision loss",
            "Stiff neck with high fever"
        ]
    },
    "migraine": {
        "specialty": "Neurology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Migraine with aura",
            "Migraine without aura",
            "Tension headache"
        ],
        "emergency_signs": [
            "New, unusual neurological symptoms",
            "Worst headache of your life",
            "Loss of consciousness"
        ]
    },
    "abdominal_pain": {
        "specialty": "Gastroenterology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Gastritis or acid reflux",
            "Food poisoning or gastroenteritis",
            "Constipation or indigestion",
            "Appendicitis or gallbladder issues"
        ],
        "emergency_signs": [
            "Severe, sudden unbearable pain",
            "Vomiting blood or black stools",
            "Unable to keep any fluids down for 24 hours",
            "Hard, rigid abdomen"
        ]
    },
    "vomiting": {
        "specialty": "Gastroenterology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Viral gastroenteritis (stomach bug)",
            "Food poisoning",
            "Gastritis",
            "Motion sickness or pregnancy"
        ],
        "emergency_signs": [
            "Vomiting blood or material looking like coffee grounds",
            "Signs of severe dehydration",
            "Accompanying severe abdominal pain",
            "Inability to keep fluids down for over 24 hours"
        ]
    },
    "diarrhea": {
        "specialty": "Gastroenterology",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Food poisoning",
            "Viral gastroenteritis",
            "Irritable Bowel Syndrome (IBS)",
            "Medication side effect"
        ],
        "emergency_signs": [
            "Bloody or black stools",
            "Signs of severe dehydration (no urine)",
            "High fever lasting days",
            "Severe abdominal pain"
        ]
    },
    "diabetes_related_concerns": {
        "specialty": "Endocrinology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Hyperglycemia (High blood sugar)",
            "Hypoglycemia (Low blood sugar)",
            "Diabetic neuropathy symptoms",
            "General diabetes management"
        ],
        "emergency_signs": [
            "Loss of consciousness",
            "Severe confusion or slurred speech",
            "Fruity-smelling breath with rapid breathing",
            "Inability to consume sugar during a low episode"
        ]
    },
    "blood_pressure_concerns": {
        "specialty": "Cardiology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Hypertension (High BP)",
            "Hypotension (Low BP)",
            "Medication side effects",
            "Stress or anxiety induced"
        ],
        "emergency_signs": [
            "BP reading above 180/120",
            "Accompanying severe chest pain",
            "Accompanying severe headache or vision changes",
            "Fainting or severe dizziness"
        ]
    },
    "pregnancy": {
        "specialty": "Gynecology",
        "care_type": "maternal",
        "default_priority": "medium",
        "possible_categories": [
            "Routine pregnancy symptoms",
            "Early labor signs",
            "Normal hormonal changes",
            "Nutritional deficiency"
        ],
        "emergency_signs": [
            "Heavy vaginal bleeding",
            "Severe abdominal or pelvic pain",
            "Decreased fetal movement",
            "Severe swelling of hands/face with headache",
            "Gush of fluid from vagina"
        ]
    },
    "menstrual_problems": {
        "specialty": "Gynecology",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Dysmenorrhea (painful periods)",
            "Hormonal imbalance",
            "Endometriosis or PCOS",
            "Stress or lifestyle changes"
        ],
        "emergency_signs": [
            "Soaking through a pad/tampon every hour for consecutive hours",
            "Severe pain preventing standing or walking",
            "Fainting or severe dizziness due to blood loss"
        ]
    },
    "eye_problems": {
        "specialty": "Ophthalmology",
        "care_type": "eye",
        "default_priority": "low",
        "possible_categories": [
            "Conjunctivitis (Pink eye)",
            "Dry eye syndrome",
            "Eye strain",
            "Corneal abrasion or allergy"
        ],
        "emergency_signs": [
            "Sudden loss of vision",
            "Severe eye pain",
            "Chemical exposure to the eye",
            "Foreign body penetrating the eye"
        ]
    },
    "skin_problems": {
        "specialty": "Dermatology",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Contact dermatitis or allergy",
            "Fungal infection",
            "Eczema or psoriasis",
            "Viral exanthem"
        ],
        "emergency_signs": [
            "Rash accompanying difficulty breathing (anaphylaxis)",
            "Rapidly spreading red, hot, swollen skin",
            "Severe peeling or blistering of large areas of skin"
        ]
    },
    "tooth_pain": {
        "specialty": "Dentistry",
        "care_type": "dental",
        "default_priority": "low",
        "possible_categories": [
            "Dental cavity",
            "Tooth abscess or infection",
            "Gum disease",
            "Impacted wisdom tooth"
        ],
        "emergency_signs": [
            "Severe facial swelling",
            "Difficulty swallowing or breathing",
            "Uncontrollable bleeding from the mouth",
            "High fever with facial pain"
        ]
    },
    "ear_pain": {
        "specialty": "ENT",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Middle ear infection (Otitis Media)",
            "Swimmer's ear (Otitis Externa)",
            "Earwax impaction",
            "Referred pain from teeth or jaw"
        ],
        "emergency_signs": [
            "High fever and stiff neck",
            "Swelling and redness behind the ear",
            "Sudden severe hearing loss",
            "Blood or pus discharging heavily from ear"
        ]
    },
    "throat_pain": {
        "specialty": "ENT",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Viral pharyngitis (common cold)",
            "Strep throat (Bacterial)",
            "Tonsillitis",
            "Allergies or acid reflux"
        ],
        "emergency_signs": [
            "Inability to swallow saliva (drooling)",
            "Severe difficulty breathing",
            "Muffled or 'hot potato' voice",
            "Significant neck swelling"
        ]
    },
    "back_pain": {
        "specialty": "Orthopedics",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Muscle strain or spasm",
            "Herniated disc",
            "Sciatica",
            "Arthritis or posture issues"
        ],
        "emergency_signs": [
            "Loss of bowel or bladder control",
            "New numbness or weakness in the legs",
            "Pain following a severe traumatic injury",
            "Accompanying high fever"
        ]
    },
    "joint_pain": {
        "specialty": "Orthopedics",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Osteoarthritis",
            "Rheumatoid arthritis",
            "Sprain or strain",
            "Gout"
        ],
        "emergency_signs": [
            "Joint is hot, swollen, and red with fever",
            "Inability to bear any weight on the joint",
            "Visible deformity of the joint"
        ]
    },
    "fracture_trauma": {
        "specialty": "Orthopedics",
        "care_type": "emergency",
        "default_priority": "high",
        "possible_categories": [
            "Bone fracture",
            "Severe sprain",
            "Dislocation",
            "Muscle tear"
        ],
        "emergency_signs": [
            "Bone puncturing the skin",
            "Severe, uncontrollable bleeding",
            "Loss of sensation or pulse below the injury",
            "Severe head trauma with loss of consciousness"
        ]
    },
    "urinary_problems": {
        "specialty": "Urology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Urinary Tract Infection (UTI)",
            "Kidney stones",
            "Prostate issues",
            "Bladder irritation"
        ],
        "emergency_signs": [
            "Inability to pass any urine",
            "Visible large amounts of blood in urine",
            "Accompanying high fever and severe back/flank pain"
        ]
    },
    "kidney_problems": {
        "specialty": "Nephrology",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Kidney stones",
            "Kidney infection (Pyelonephritis)",
            "Chronic kidney disease exacerbation",
            "Dehydration"
        ],
        "emergency_signs": [
            "Severe, unbearable flank pain",
            "Inability to urinate",
            "Severe confusion or lethargy",
            "Vomiting preventing fluid intake"
        ]
    },
    "child_illness": {
        "specialty": "Pediatrics",
        "care_type": "pediatric",
        "default_priority": "medium",
        "possible_categories": [
            "Viral infection",
            "Bacterial infection",
            "Gastrointestinal illness",
            "Teething or normal developmental issues"
        ],
        "emergency_signs": [
            "Fever in infant under 3 months",
            "Child is unresponsive or extremely difficult to wake",
            "Severe working hard to breathe (chest caving in)",
            "Signs of severe dehydration (no tears, dry diapers)"
        ]
    },
    "allergy_symptoms": {
        "specialty": "General Medicine",
        "care_type": "regular",
        "default_priority": "low",
        "possible_categories": [
            "Seasonal allergies (Hay fever)",
            "Mild food allergy",
            "Pet or dust allergy",
            "Contact dermatitis"
        ],
        "emergency_signs": [
            "Swelling of the lips, tongue, or throat",
            "Severe difficulty breathing or wheezing",
            "Feeling faint or dizzy (drop in BP)",
            "Widespread hives spreading rapidly"
        ]
    },
    "mental_health_concerns": {
        "specialty": "Psychiatry",
        "care_type": "regular",
        "default_priority": "medium",
        "possible_categories": [
            "Anxiety or panic attack",
            "Depressive episode",
            "Stress-related symptoms",
            "Sleep disorder"
        ],
        "emergency_signs": [
            "Active thoughts of self-harm or suicide",
            "Auditory or visual hallucinations causing distress",
            "Severe inability to care for basic needs",
            "Harmful behavior towards others"
        ]
    }
}
