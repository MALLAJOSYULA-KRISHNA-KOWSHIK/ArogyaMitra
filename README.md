🏥 ArogyaMitra

AI-Powered · Voice-First · Multilingual Healthcare Assistance

<p align="center">
  <b>Making healthcare navigation simpler, smarter, and more accessible.</b>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/AI-Qwen%202.5%203B-blueviolet?style=for-the-badge" />
  <img src="https://img.shields.io/badge/LLM-Ollama-black?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React-61DAFB?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge" />
</p>
<p align="center">
  <a href="#-overview">Overview</a> •
  <a href="#-features">Features</a> •
  <a href="#-ai-engine">AI Engine</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-installation">Installation</a>
</p>

⸻

✨ Overview

ArogyaMitra is an offline-first, multilingual healthcare assistance platform designed to improve access to healthcare services in rural and underserved communities.

Powered by Qwen 2.5 3B, running locally through Ollama, ArogyaMitra understands natural-language voice commands and converts them into structured application actions.

From discovering healthcare facilities to managing appointments and accessing health records, the platform combines AI and accessible design to simplify healthcare navigation.

🎯 Our Mission: Make essential healthcare services easier to discover and access, regardless of language or technical literacy.

⸻

📌 Table of Contents

* Features
* AI Engine
* Architecture
* Technology Stack
* Project Structure
* Installation
* Future Roadmap
* Disclaimer

⸻

🚀 Features

<table>
<tr>
<td width="50%">

🤖 Local AI Assistant

* Qwen 2.5 3B integration
* Local inference using Ollama
* Natural-language intent recognition
* Structured AI responses

</td>
<td width="50%">

🎙️ Voice Navigation

* Speech-to-text
* Text-to-speech
* Hands-free navigation
* Multilingual voice interaction

</td>
</tr>
<tr>
<td width="50%">

🌐 Multilingual Interface

* English and Hindi UI
* Telugu, Hindi and English voice interaction
* i18next localization

</td>
<td width="50%">

🏥 Healthcare Discovery

* Hospital and clinic discovery
* Interactive maps
* OpenStreetMap integration

</td>
</tr>
<tr>
<td width="50%">

📅 Appointment Management

* Appointment requests
* Patient health records
* Prescription and document uploads

</td>
<td width="50%">

🔔 Accessibility

* Medication reminders
* Appointment reminders
* Progressive Web App support
* Offline-oriented experience

</td>
</tr>
</table>

⸻

🧠 AI Engine

ArogyaMitra uses a locally hosted LLM to interpret user requests and generate structured navigation commands.

AI Technology

Component	Technology
Language Model	Qwen 2.5 3B
Model Runtime	Ollama
Structured Generation	Instructor
Schema Validation	Pydantic
Backend Integration	FastAPI
Voice Recognition	Web Speech API
Voice Feedback	Speech Synthesis API

How the AI works

flowchart TD
    A["🎤 User Voice Input"] --> B["Speech-to-Text"]
    B --> C["FastAPI Backend"]
    C --> D["Qwen 2.5 3B · Ollama"]
    D --> E["Instructor"]
    E --> F["Pydantic Validation"]
    F --> G["NavigationCommand JSON"]
    G --> H["React Frontend"]
    H --> I["Application Navigation"]
    G --> J["🔊 Voice Feedback"]

Structured AI Output

Instead of directly trusting free-form LLM responses, ArogyaMitra uses a defined NavigationCommand schema to validate the model output.

This makes AI-generated intents easier for the application to consume.

<details>
<summary><b>🔍 Explore the AI voice navigation workflow</b></summary>

1. The user speaks a request.
2. The browser converts speech into text.
3. The backend receives the transcript and selected language.
4. Qwen interprets the user’s intent.
5. Instructor generates structured output.
6. Pydantic validates the response.
7. The frontend processes the navigation command.
8. The application provides localized voice feedback.

See VOICE_NAVIGATION.md for implementation details.

</details>

⸻

🏗️ Architecture

ArogyaMitra follows a frontend-backend architecture with a local LLM inference layer.

flowchart TB
    subgraph Frontend
      A["React + Vite"]
      B["Voice Interface"]
      C["i18next"]
    end
    subgraph Backend
      D["FastAPI"]
      E["SQLAlchemy"]
      F["PostgreSQL"]
    end
    subgraph AI
      G["Ollama"]
      H["Qwen 2.5 3B"]
      I["Instructor + Pydantic"]
    end
    A --> D
    B --> A
    C --> A
    D --> E
    E --> F
    D --> G
    G --> H
    H --> I
    I --> D

⸻

🛠️ Technology Stack

<details open>
<summary><b>Frontend Technologies</b></summary>

* React 19
* Vite
* Tailwind CSS
* React Router
* Axios
* React-Leaflet
* i18next
* Vite PWA Plugin
* Web Speech API

</details>
<details>
<summary><b>Backend Technologies</b></summary>

* Python
* FastAPI
* PostgreSQL
* SQLAlchemy
* Alembic
* Uvicorn
* JWT Authentication
* bcrypt

</details>
<details>
<summary><b>AI and LLM Technologies</b></summary>

* Qwen 2.5 3B
* Ollama
* Instructor
* Pydantic
* OpenAI-compatible client interface

</details>

⸻

📁 Project Structure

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

⸻

⚙️ Installation

Prerequisites

* Node.js 18+
* Python 3.10+
* PostgreSQL
* Ollama

<details>
<summary><b>1. Clone the repository</b></summary>
git clone https://github.com/MALLAJOSYULA-KRISHNA-KOWSHIK/ArogyaMitra.git
cd ArogyaMitra
</details>
<details>
<summary><b>2. Configure the backend</b></summary>
cd backend
python -m venv venv

Activate the environment:

Windows

venv\Scripts\activate

Linux / macOS

source venv/bin/activate

Install dependencies:

pip install -r requirements.txt

Configure your PostgreSQL connection and other required environment variables in .env.

Run database migrations according to your project configuration:

alembic upgrade head

Start the backend:

uvicorn app.main:app --reload
</details>
<details>
<summary><b>3. Configure the frontend</b></summary>
cd frontend
npm install
npm run dev
</details>
<details>
<summary><b>4. Set up the local LLM</b></summary>

Install Ollama and pull the model:

ollama pull qwen2.5:3b

Run it:

ollama run qwen2.5:3b

Ensure the backend’s Ollama URL and model configuration match your local setup.

</details>

⸻

🔮 Future Roadmap

* [ ]	Conversation-aware context management
* [ ]	Retrieval-Augmented Generation (RAG)
* [ ]	Multilingual voice-command evaluation
* [ ]	LLM accuracy and latency benchmarks
* [ ]	Improved offline voice capabilities
* [ ]	Expanded regional language support

⸻

📚 Documentation

Resource	Description
Voice Navigation	AI voice assistant architecture and workflow
Source Code	Complete project repository

⸻

⚠️ Medical Disclaimer

ArogyaMitra is a non-diagnostic healthcare assistance platform. It does not replace professional medical advice, diagnosis, prescriptions, or emergency medical services.

⸻

👨‍💻 Developer

M. Krishna Koushik

GitHub

⸻

<p align="center">
  <b>Built with ❤️ to make healthcare more accessible through AI and technology.</b>
</p>