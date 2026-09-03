from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import List, Optional, Literal, Dict, Any
import asyncio
import os
import instructor
from openai import OpenAI
from app.symptom_registry import SYMPTOM_ASSESSMENT_REGISTRY

router = APIRouter(prefix="/symptom-assessment", tags=["symptom-assessment"])

def _get_llm_client():
    return instructor.from_openai(OpenAI(
        base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1"),
        api_key="ollama",
        timeout=30.0
    ), mode=instructor.Mode.JSON)

class QAHistory(BaseModel):
    question: str
    answer: str

class AssessmentRequest(BaseModel):
    language: str
    symptom: str
    history: List[QAHistory]
    asked_questions: List[str] = []
    extracted_answers: Dict[str, Any] = {}

class AssessmentResponse(BaseModel):
    is_complete: bool = Field(description="Set to true if you have enough information to provide an assessment, or if emergency signs are detected.")
    next_question: Optional[str] = Field(description="If not complete, the next follow-up question to ask in the requested language.")
    requires_urgent_care: Optional[bool] = Field(description="Set to true if emergency signs are detected.")
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]] = Field(description="The determined priority level.")
    possible_categories: Optional[List[str]] = Field(description="List of possible condition categories.")
    specialty: Optional[str] = Field(description="Recommended medical specialty.")
    care_type: Optional[str] = Field(description="Type of care (e.g. emergency, regular, etc).")
    disclaimer: str = Field(description="A disclaimer that this is not a diagnosis, translated to the requested language.")
    asked_questions: List[str] = Field(description="The list of all conceptual questions that have been asked so far (e.g., 'duration', 'severity', 'fever', 'nausea', 'other_symptoms').")
    extracted_answers: Dict[str, Any] = Field(description="A dictionary storing the extracted answers for the asked questions. For example: {'duration': 'today', 'severity': 4, 'fever': False, 'other_symptoms': False}.")

@router.post("/chat", response_model=AssessmentResponse)
async def assess_symptom(req: AssessmentRequest):
    symptom_data = SYMPTOM_ASSESSMENT_REGISTRY.get(req.symptom)
    
    if not symptom_data:
        # Fallback to general if symptom key doesn't exactly match
        symptom_data = {
            "specialty": "General Medicine",
            "care_type": "regular",
            "default_priority": "medium",
            "possible_categories": ["Various possible causes"],
            "emergency_signs": ["Difficulty breathing", "Severe pain", "Loss of consciousness", "Severe bleeding"]
        }
        
    client = _get_llm_client()
    
    # Format conversation history
    history_text = ""
    for idx, qa in enumerate(req.history):
        history_text += f"Q{idx+1}: {qa.question}\nA{idx+1}: {qa.answer}\n\n"
        
    if not history_text:
        history_text = "No questions asked yet."
        
    target_lang = req.language
    if target_lang == "te":
        target_lang = "Telugu"
    elif target_lang == "hi":
        target_lang = "Hindi"
    else:
        target_lang = "English"

    system_prompt = f"""You are the Arogyamitra AI Symptom Guide.
Your role is to assess the user's symptoms by asking relevant follow-up questions one by one.
You MUST output your response in valid JSON matching the schema.

Target Symptom Category: {req.symptom.replace('_', ' ').title()}
Possible Categories: {', '.join(symptom_data['possible_categories'])}
Emergency Signs to watch for: {', '.join(symptom_data['emergency_signs'])}
Target Language: {target_lang} (ALL strings meant for the user must be in {target_lang})

Current State:
Asked Questions: {req.asked_questions}
Extracted Answers: {req.extracted_answers}

RULES:
1. DO NOT claim to diagnose.
2. Ask ONE concise, relevant follow-up question at a time.
3. NEVER ask a question if its concept is already in the Extracted Answers or if you've already asked it.
4. If the user says "No", "Nothing else", "That's it" (or equivalents) to a generic question like "Any other symptoms?", you MUST set "other_symptoms": False in extracted_answers and NEVER ask it again.
5. Update extracted_answers with ALL information gathered from the user's latest response.
6. If the user's answers indicate ANY of the Emergency Signs, IMMEDIATELY set is_complete=true, requires_urgent_care=true, and priority=CRITICAL or HIGH.
7. CRITICAL: If you have gathered sufficient information (duration, severity) AND ruled out emergencies, or if "other_symptoms" is False, you MUST immediately set is_complete=true and stop asking questions.
8. If is_complete=true, you MUST provide exactly the top 1-3 most likely SPECIFIC condition categories based on the user's answers in possible_categories. DO NOT just say 'Various possible causes'. Provide specialty ({symptom_data['specialty']}), care_type ({symptom_data['care_type']}), and priority. Do NOT output a next_question.
9. Always append the new question's conceptual name (e.g., "nausea") to asked_questions.
10. The disclaimer MUST say: "These are possible causes for educational purposes only. This is not a diagnosis. Please consult a qualified healthcare professional." translated into {target_lang}.
"""

    try:
        # HARD STOP: If we have enough history or user explicitly said no other symptoms
        force_complete = len(req.history) >= 7 or req.extracted_answers.get("other_symptoms") is False
        
        user_message = f"Here is the conversation so far:\n{history_text}\nBased on this and the Current State, generate the next step."
        if force_complete:
            user_message += "\n\nCRITICAL INSTRUCTION: The user has no other symptoms or we have asked enough questions. You MUST set is_complete=true immediately and provide the top 1-3 specific possible categories based on the symptoms discussed. Do NOT ask any more questions."
            
        response_data = await asyncio.to_thread(
            client.chat.completions.create,
            model="qwen2.5:3b",
            response_model=AssessmentResponse,
            messages=[
                {"role": "system", "content": system_prompt.strip()},
                {"role": "user", "content": user_message}
            ],
            temperature=0.1
        )
        
        # Another safety check post-LLM
        if force_complete or response_data.extracted_answers.get("other_symptoms") is False or len(response_data.asked_questions) >= 8:
            response_data.is_complete = True
            response_data.next_question = None
            
        return response_data
    except Exception as e:
        import logging
        logging.error(f"Symptom Assessment LLM Error: {e}")
        # Return a safe fallback completion
        return AssessmentResponse(
            is_complete=True,
            next_question=None,
            requires_urgent_care=False,
            priority=symptom_data["default_priority"].upper(),
            possible_categories=symptom_data["possible_categories"],
            specialty=symptom_data["specialty"],
            care_type=symptom_data["care_type"],
            disclaimer="This is not a diagnosis. A healthcare professional should evaluate your symptoms.",
            asked_questions=req.asked_questions,
            extracted_answers=req.extracted_answers
        )
