🏥 ArogyaMitra — Voice-First AI Healthcare Assistance Platform

Healthcare guidance, closer to you.

ArogyaMitra is an offline-first, multilingual digital healthcare assistance platform designed to improve healthcare accessibility for rural and underserved communities.

It combines Large Language Models (LLMs), voice interaction, structured AI outputs, geospatial healthcare discovery, and multilingual interfaces to help users navigate essential healthcare services with minimal technical knowledge.

The platform integrates a locally running Qwen 2.5 3B model through Ollama to interpret natural-language voice commands and convert them into structured application actions.

ArogyaMitra is a non-diagnostic healthcare assistance platform. It supports healthcare navigation and access to information, not medical diagnosis or treatment.

⸻

🌟 Key Features

🤖 1. Local LLM-Powered Voice Assistant

ArogyaMitra integrates Qwen 2.5 3B using Ollama to understand natural-language user requests.

* Local LLM inference without depending on a third-party hosted LLM API.
* Natural-language intent recognition.
* Maps user requests to predefined application actions.
* Identifies relevant medical specialties for healthcare navigation.
* Generates localized voice feedback.
* Uses structured outputs instead of relying on unrestricted text responses.

Example:

User: “Mera pet bahut dard kar raha hai, koi aspatal batao.”

The system interprets the request and generates a structured navigation command to find an appropriate healthcare facility.

🎙️ 2. Voice Navigation (Speech-to-Text + Text-to-Speech)

Designed for users who may find traditional interfaces difficult to operate.

* Browser-based speech recognition using the Web Speech API.
* Converts spoken requests into text.
* Sends transcripts to the backend for LLM-based intent parsing.
* Uses browser speech synthesis to communicate responses.
* Supports localized voice feedback based on the selected language.

🧠 3. Structured LLM Output Generation

To make LLM responses usable by the application, ArogyaMitra uses:

* Qwen 2.5 3B: Natural-language understanding.
* Ollama: Local model serving.
* Instructor: Structured LLM response generation.
* Pydantic: Schema validation.

The NavigationCommand schema defines supported intents, medical specialties, and voice feedback.

This allows the frontend to consume predictable structured responses instead of processing arbitrary LLM-generated text.

🌐 4. Multilingual Accessibility

* Internationalization using i18next and react-i18next.
* English and Hindi application interface.
* Hindi, Telugu, and English voice interaction as documented in the voice navigation module.
* JSON-based translation dictionaries for extensibility.

🏥 5. Healthcare Facility Discovery

* Interactive maps using Leaflet and React-Leaflet.
* Discover nearby hospitals, clinics, and pharmacies.
* Integrates partner healthcare facility data with external healthcare location data.
* Uses OpenStreetMap Overpass as a fallback integration.

📅 6. Appointment and Health Record Management

* Appointment requests with partner hospitals.
* Health document and prescription uploads.
* User health record management.
* Dedicated patient and hospital/admin interfaces.

🔔 7. Health Reminders and PWA Support

* Medication reminders.
* Appointment reminders.
* Progressive Web App capabilities.
* Service-worker caching for improved accessibility in low-connectivity environments.

⸻

🏗️ AI Architecture

The voice assistant follows a structured processing pipeline:

1. User speaks a natural-language request.
2. Browser Web Speech API converts speech into text.
3. Frontend sends the transcript and selected language to the backend.
4. FastAPI forwards the request to the locally hosted Qwen model through Ollama.
5. Instructor and Pydantic constrain the response to the NavigationCommand schema.
6. Backend returns the structured intent, specialty, and localized feedback.
7. React Router executes the corresponding application navigation.
8. Browser speech synthesis communicates the response to the user.

Architecture Diagram

flowchart TD
    A["User Voice Input"] --> B["Browser Speech Recognition"]
    B --> C["Speech-to-Text Transcript"]
    C --> D["FastAPI Voice Endpoint"]
    D --> E["Qwen 2.5 3B via Ollama"]
    E --> F["Instructor"]
    F --> G["Pydantic Schema Validation"]
    G --> H["NavigationCommand JSON"]
    H --> I["React Frontend"]
    I --> J["Application Navigation"]
    H --> K["Text-to-Speech Feedback"]

⸻

🧠 LLM Engineering Concepts

Concept	Implementation
LLM Integration	Qwen 2.5 3B
Local Inference	Ollama
Prompt Engineering	Intent-specific system instructions
Structured Generation	Instructor
Output Validation	Pydantic
Intent Recognition	Predefined navigation intents
Multilingual Interaction	Selected-language context
Application Integration	FastAPI + React Router
Voice Interface	Web Speech API

⸻

🛠️ Technology Stack

Frontend

* React 19
* Vite
* Tailwind CSS
* React Router
* Axios
* Leaflet / React-Leaflet
* i18next
* Vite PWA Plugin
* Web Speech API

Backend

* Python
* FastAPI
* PostgreSQL
* SQLAlchemy
* Alembic
* Uvicorn
* JWT Authentication
* bcrypt

AI / LLM

* Qwen 2.5 3B
* Ollama
* Instructor
* Pydantic
* OpenAI-compatible client interface

⸻

📂 Project Structure

ArogyaMitra/
│
├── backend/
│   └── app/
│       └── routers/
│           └── voice.py
│
├── frontend/
│   └── src/
│       └── pages/
│           └── LandingPage.jsx
│
├── VOICE_NAVIGATION.md
├── README.md
└── ...

The voice navigation implementation is primarily documented in:

* backend/app/routers/voice.py
* frontend/src/pages/LandingPage.jsx

⸻

🚀 Getting Started

Prerequisites

* Node.js 18+
* Python 3.10+
* PostgreSQL
* Ollama

1. Clone the repository

git clone https://github.com/MALLAJOSYULA-KRISHNA-KOWSHIK/ArogyaMitra.git
cd ArogyaMitra

2. Backend Setup

cd backend
python -m venv venv

Activate the virtual environment:

Windows

venv\Scripts\activate

Linux / macOS

source venv/bin/activate

Install dependencies:

pip install -r requirements.txt

Configure your PostgreSQL connection and other required environment variables in your local .env file.

Initialize the database:

python create_db.py
alembic upgrade head
python seed_db.py

Start the backend:

uvicorn app.main:app --reload

Backend API:

http://localhost:8000

API documentation:

http://localhost:8000/docs

3. Frontend Setup

Open another terminal:

cd frontend
npm install
npm run dev

Frontend:

http://localhost:5173

4. Local LLM Setup

Install and start Ollama.

Pull the Qwen model:

ollama pull qwen2.5:3b

Run the model:

ollama run qwen2.5:3b

Ensure the backend’s OLLAMA_BASE_URL points to the running Ollama service.

For voice interaction, allow microphone access in a supported browser.

⸻

🔐 Security and Privacy

* Local LLM inference through Ollama.
* Password hashing using bcrypt.
* JWT-based authentication.
* Backend-managed external API integrations.
* Structured validation of LLM-generated commands.

Local inference reduces dependence on external LLM providers, but does not by itself guarantee complete application-wide offline operation or end-to-end privacy.

⸻

🔮 Future Improvements

* Conversation-aware context management.
* Retrieval-Augmented Generation (RAG) using trusted healthcare information.
* Automated multilingual voice-command evaluation.
* LLM response accuracy and latency benchmarking.
* Improved fallback handling for unavailable models and speech recognition.
* Expanded regional language support.

⸻

⚠️ Medical Disclaimer

ArogyaMitra is designed as a non-diagnostic healthcare assistance and navigation platform. It does not replace qualified healthcare professionals, medical diagnosis, prescriptions, or emergency medical services.

⸻

👨‍💻 Developer

M. Krishna Koushik

GitHub: MALLAJOSYULA-KRISHNA-KOWSHIK

Built with the goal of making healthcare information and services more accessible through AI and voice technology.