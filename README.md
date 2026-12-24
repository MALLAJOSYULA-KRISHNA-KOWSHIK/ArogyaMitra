🏥 ArogyaMitra

AI-Powered • Voice-First • Multilingual Healthcare Assistance

<p align="center">
  <strong>Making Healthcare Accessible Through Voice and Artificial Intelligence.</strong>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/AI-Qwen%202.5%203B-8A2BE2?style=for-the-badge" />
  <img src="https://img.shields.io/badge/LLM-Ollama-black?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge" />
</p>
<p align="center">
  <a href="#-overview">Overview</a> •
  <a href="#-features">Features</a> •
  <a href="#-ai-engine">AI Engine</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-installation">Installation</a>
</p>

⸻

🌟 01. Overview

ArogyaMitra is an offline-first, multilingual healthcare assistance platform designed to improve healthcare accessibility for rural and underserved communities.

It combines Large Language Models (LLMs), voice interaction, structured AI outputs, geospatial healthcare discovery, and multilingual interfaces to simplify access to essential healthcare services.

At its core, ArogyaMitra integrates Qwen 2.5 3B through Ollama to understand natural-language voice commands and convert them into structured application actions.

Instead of navigating complicated menus, users can interact with the platform using natural speech.

🎯 Our Mission

Make healthcare information and navigation more accessible, regardless of language, technical literacy, or connectivity limitations.

💡 What makes ArogyaMitra different?

* Local LLM inference instead of depending entirely on cloud-based AI services.
* Voice-first interaction for easier accessibility.
* Structured AI responses using Instructor and Pydantic.
* Multilingual interaction supporting regional language accessibility.
* Healthcare discovery through interactive maps.
* An offline-oriented application experience.

⸻

🚀 02. Features

<table>
<tr>
<td width="50%" valign="top">

🤖 Local AI Assistant

* Qwen 2.5 3B integration
* Ollama local inference
* Natural-language intent recognition
* Structured AI responses
* Application navigation commands

</td>
<td width="50%" valign="top">

🎙️ Voice Interaction

* Speech-to-text
* Text-to-speech
* Hands-free navigation
* Multilingual voice feedback
* Natural-language commands

</td>
</tr>
<tr>
<td width="50%" valign="top">

🌐 Multilingual Accessibility

* English interface
* Hindi interface
* Telugu voice interaction
* i18next localization
* Language-aware responses

</td>
<td width="50%" valign="top">

🏥 Healthcare Discovery

* Hospital discovery
* Clinic and pharmacy discovery
* Interactive maps
* OpenStreetMap integration
* Location-based exploration

</td>
</tr>
<tr>
<td width="50%" valign="top">

📅 Healthcare Management

* Appointment requests
* Patient health records
* Prescription uploads
* Document management

</td>
<td width="50%" valign="top">

🔔 Accessibility & PWA

* Medication reminders
* Appointment reminders
* Progressive Web App support
* Service-worker caching
* Offline-oriented experience

</td>
</tr>
</table>

⸻

🧠 03. AI Engine

ArogyaMitra uses a locally hosted Large Language Model to interpret natural-language requests and generate structured navigation commands.

AI Technology Stack

Component	Technology	Responsibility
Language Model	Qwen 2.5 3B	Natural-language understanding
Model Runtime	Ollama	Local model inference
Structured Generation	Instructor	Structured LLM outputs
Validation	Pydantic	Schema validation
Backend	FastAPI	AI request processing
Speech Recognition	Web Speech API	Voice-to-text
Speech Synthesis	Browser Speech API	Text-to-voice

How the AI Works

The following is the logical processing flow of the voice assistant.

                  ┌──────────────────────┐
                  │      USER INPUT      │
                  │  Telugu / Hindi /    │
                  │       English       │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │   SPEECH-TO-TEXT     │
                  │   Web Speech API     │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │    FASTAPI BACKEND   │
                  │ Transcript + Language│
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │     OLLAMA RUNTIME   │
                  │    Qwen 2.5 3B       │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │      INSTRUCTOR      │
                  │ Structured Generation│
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │   PYDANTIC SCHEMA    │
                  │      Validation      │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │  NAVIGATION COMMAND  │
                  │     JSON OUTPUT      │
                  └──────────┬───────────┘
                             │
                  ┌──────────┴───────────┐
                  ▼                      ▼
          ┌──────────────┐       ┌──────────────┐
          │ React Router │       │ Voice Output │
          │ Navigation   │       │ Speech API   │
          └──────────────┘       └──────────────┘

Explore the AI Processing Stages

<details>
<summary><strong>🎤 Stage 1 — Voice Recognition</strong></summary>

The user interacts with ArogyaMitra using natural speech.

The browser’s Web Speech API converts the audio input into a text transcript.

Input example:

Find a nearby hospital for me.

The transcript is forwarded to the backend along with the selected language.

</details>
<details>
<summary><strong>🧠 Stage 2 — LLM Intent Recognition</strong></summary>

The backend sends the request to Qwen 2.5 3B through Ollama.

The model interprets the user’s natural-language request and identifies the intended application action.

Example intent:

FIND_HOSPITAL
</details>
<details>
<summary><strong>⚙️ Stage 3 — Structured Output Generation</strong></summary>

Instructor and Pydantic are used to generate and validate responses against the defined NavigationCommand schema.

This allows the application to consume structured information instead of relying on arbitrary natural-language output.

</details>
<details>
<summary><strong>📦 Stage 4 — Frontend Integration</strong></summary>

The validated response is returned to the frontend.

The application processes the navigation command and routes the user to the corresponding supported feature.

</details>
<details>
<summary><strong>🔊 Stage 5 — Voice Feedback</strong></summary>

The browser’s speech synthesis API communicates the response to the user in the selected language, where supported.

</details>

⸻

🏗️ 04. System Architecture

ArogyaMitra follows a frontend-backend architecture with a separate local AI inference layer.

High-Level Architecture

                         ┌──────────────────────┐
                         │         USER         │
                         │ Voice / Touch Input  │
                         └──────────┬───────────┘
                                    │
                                    ▼
╔════════════════════════════════════════════════════╗
║                  FRONTEND LAYER                   ║
║                                                    ║
║  ┌────────────┐  ┌─────────────┐  ┌─────────────┐ ║
║  │ React 19   │  │ Voice UI    │  │ i18next     │ ║
║  └────────────┘  └─────────────┘  └─────────────┘ ║
║                                                    ║
╚══════════════════════╤═════════════════════════════╝
                       │ HTTP Requests
                       ▼
╔════════════════════════════════════════════════════╗
║                  BACKEND LAYER                    ║
║                                                    ║
║  ┌────────────┐  ┌─────────────┐  ┌─────────────┐ ║
║  │ FastAPI    │  │ Services    │  │ Auth        │ ║
║  └────────────┘  └─────────────┘  └─────────────┘ ║
║                                                    ║
║                  SQLAlchemy                       ║
╚═══════════╤════════════════════════╤═══════════════╝
            │                        │
            ▼                        ▼
╔══════════════════════╗  ╔════════════════════════╗
║     AI LAYER         ║  ║     DATA LAYER         ║
║                      ║  ║                        ║
║  Ollama              ║  ║  PostgreSQL            ║
║     │                ║  ║                        ║
║  Qwen 2.5 3B         ║  ║  Application Data      ║
║     │                ║  ║                        ║
║  Instructor          ║  ║                        ║
║     │                ║  ║                        ║
║  Pydantic            ║  ║                        ║
╚══════════════════════╝  ╚════════════════════════╝

Architecture Components

<details>
<summary><strong>🎨 Frontend Layer — React + Vite</strong></summary>

Responsible for:

* User interface and navigation.
* Voice interaction.
* Language selection and localization.
* Healthcare discovery.
* Patient-facing application screens.
* API communication.

</details>
<details>
<summary><strong>⚙️ Backend Layer — FastAPI</strong></summary>

Responsible for:

* REST API endpoints.
* Authentication and authorization.
* Application business logic.
* Database operations.
* Voice assistant integration.
* LLM request processing.

</details>
<details>
<summary><strong>🧠 AI Layer — Qwen + Ollama</strong></summary>

Responsible for:

* Natural-language understanding.
* Intent recognition.
* Structured response generation.
* Navigation command generation.
* Schema-based response validation.

</details>
<details>
<summary><strong>🗄️ Database Layer — PostgreSQL</strong></summary>

Responsible for persistent application data, including supported user, appointment, and healthcare records.

SQLAlchemy provides database interaction, while Alembic manages schema migrations.

</details>

⸻

📂 05. Project Structure

Explore the main components of the project.

ArogyaMitra/
│
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   └── voice.py
│   │   │
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── requirements.txt
│   └── alembic/
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   └── LandingPage.jsx
│   │   │
│   │   ├── components/
│   │   ├── services/
│   │   └── ...
│   │
│   └── package.json
│
├── VOICE_NAVIGATION.md
├── README.md
└── ...

Explore Individual Components

<details>
<summary><strong>📁 backend/app/routers/voice.py</strong></summary>

Handles the backend voice assistant endpoint and its LLM integration.

</details>
<details>
<summary><strong>📁 frontend/src/pages/LandingPage.jsx</strong></summary>

Contains the frontend landing page and documented voice interaction interface.

</details>
<details>
<summary><strong>📄 VOICE_NAVIGATION.md</strong></summary>

Provides detailed documentation of the voice navigation implementation and AI processing workflow.

</details>

⸻

🛠️ 06. Technology Stack

<table>
<tr>
<th>Category</th>
<th>Technologies</th>
</tr>
<tr>
<td><strong>Frontend</strong></td>
<td>React 19, Vite, Tailwind CSS, React Router, Axios</td>
</tr>
<tr>
<td><strong>Backend</strong></td>
<td>Python, FastAPI, Uvicorn</td>
</tr>
<tr>
<td><strong>Database</strong></td>
<td>PostgreSQL, SQLAlchemy, Alembic</td>
</tr>
<tr>
<td><strong>AI / LLM</strong></td>
<td>Qwen 2.5 3B, Ollama, Instructor, Pydantic</td>
</tr>
<tr>
<td><strong>Voice</strong></td>
<td>Web Speech API, Speech Synthesis API</td>
</tr>
<tr>
<td><strong>Localization</strong></td>
<td>i18next, react-i18next</td>
</tr>
<tr>
<td><strong>Maps</strong></td>
<td>Leaflet, React-Leaflet, OpenStreetMap</td>
</tr>
<tr>
<td><strong>Deployment</strong></td>
<td>Progressive Web App, Service Workers</td>
</tr>
</table>

⸻

⚡ 07. Installation & Setup

Prerequisites

Make sure the following are installed:

* Node.js 18+
* Python 3.10+
* PostgreSQL
* Ollama

<details>
<summary><strong>01 — Clone Repository</strong></summary>
git clone https://github.com/MALLAJOSYULA-KRISHNA-KOWSHIK/ArogyaMitra.git
cd ArogyaMitra
</details>
<details>
<summary><strong>02 — Backend Setup</strong></summary>
cd backend
python -m venv venv

Activate virtual environment:

Windows

venv\Scripts\activate

Linux / macOS

source venv/bin/activate

Install dependencies:

pip install -r requirements.txt

Configure your local .env file with the required database and application settings.

Run database migrations according to the repository configuration:

alembic upgrade head

Start the backend:

uvicorn app.main:app --reload

Backend:

http://localhost:8000

API documentation:

http://localhost:8000/docs
</details>
<details>
<summary><strong>03 — Frontend Setup</strong></summary>

Open another terminal:

cd frontend
npm install
npm run dev

Frontend:

http://localhost:5173
</details>
<details>
<summary><strong>04 — Local AI Setup</strong></summary>

Install Ollama and pull the Qwen model:

ollama pull qwen2.5:3b

Run the model:

ollama run qwen2.5:3b

Ensure the backend’s Ollama URL and model configuration match your local environment.

</details>

⸻

🔐 08. Security & Privacy

ArogyaMitra incorporates several application security measures:

* JWT-based authentication.
* Password hashing using bcrypt.
* Backend-managed API integrations.
* Structured validation of LLM-generated commands.
* Local LLM inference using Ollama.

Privacy consideration: Local LLM inference reduces dependence on external LLM providers, but does not automatically make every application component fully offline or guarantee end-to-end privacy.

⸻

🔮 09. Future Roadmap

The following are planned improvements, not claims about existing functionality.

* [ ]	Conversation-aware context management.
* [ ]	Retrieval-Augmented Generation (RAG).
* [ ]	Multilingual voice-command evaluation.
* [ ]	LLM accuracy and latency benchmarking.
* [ ]	Improved offline speech recognition.
* [ ]	Expanded regional language support.
* [ ]	Enhanced fallback handling for unavailable AI services.

⸻

📚 10. Documentation

Resource	Description
Voice Navigation	Detailed AI voice navigation documentation
GitHub Repository	Complete source code

⸻

⚠️ Medical Disclaimer

ArogyaMitra is a non-diagnostic healthcare assistance platform.

It does not replace professional medical advice, diagnosis, prescriptions, or emergency medical services. Users should consult qualified healthcare professionals for medical decisions.

⸻

👨‍💻 Developer

M. Krishna Koushik

GitHub Profile

⸻

<p align="center">
  <strong>Built with ❤️ to make healthcare more accessible through AI and technology.</strong>
</p>
<p align="center">
  <i>Voice • Intelligence • Accessibility</i>
</p>