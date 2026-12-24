🩺 ArogyaMitra

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=24&duration=3000&pause=900&color=38BDF8&center=true&vCenter=true&width=650&lines=Healthcare+that+speaks+your+language.;Voice-first.+AI-powered.+Accessible.;Making+healthcare+interaction+simpler." alt="ArogyaMitra animated tagline" />
</p>
<p align="center">
  An offline-first, multilingual, voice-enabled healthcare assistance platform powered by local AI.
</p>
<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-ai-engine">AI Engine</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-documentation">Documentation</a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/AI-Qwen%202.5%203B-8B5CF6?style=for-the-badge" />
  <img src="https://img.shields.io/badge/LLM-Ollama-111827?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Frontend-React-149ECA?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge" />
</p>

⸻

🌍 The Vision

Healthcare should not be difficult to access because of language, technology or complicated interfaces.

ArogyaMitra aims to simplify healthcare interaction through conversational AI and voice-based navigation.

Users can interact with the platform naturally, discover healthcare facilities, manage appointment requests and access healthcare-related information without depending entirely on traditional navigation.

The core idea is simple:

Make technology understand people instead of forcing people to understand technology.

✨ Features

<table>
<tr>
<td width="50%">

🎙️ Voice-first interaction

Interact using speech rather than navigating every screen manually.

</td>
<td width="50%">

🧠 Local AI engine

Natural-language intent processing using Qwen 2.5 3B through Ollama.

</td>
</tr>
<tr>
<td>

🌐 Multilingual experience

English and Hindi interface with multilingual voice interaction.

</td>
<td>

🏥 Healthcare discovery

Explore healthcare facilities using map-based discovery.

</td>
</tr>
<tr>
<td>

📅 Appointment requests

Submit healthcare appointment requests.

</td>
<td>

📂 Health records

Upload and access healthcare-related documents.

</td>
</tr>
<tr>
<td>

🔔 Reminders

Manage healthcare-related reminders.

</td>
<td>

📱 PWA capabilities

Progressive Web App and service-worker support.

</td>
</tr>
</table>

🤖 AI Engine

ArogyaMitra integrates a locally hosted language model to interpret natural-language input and produce structured application commands.

The AI pipeline

       ┌─────────────────────┐
       │     USER INPUT      │
       │    Voice / Text     │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │   SPEECH-TO-TEXT    │
       │    Web Speech API   │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │    FASTAPI BACKEND  │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │   OLLAMA + QWEN     │
       │      2.5 3B         │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │ INSTRUCTOR +        │
       │ PYDANTIC SCHEMAS    │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │ STRUCTURED COMMAND  │
       │ NavigationCommand   │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │ FRONTEND EXECUTION  │
       └──────────┬──────────┘
                  │
                  ▼
       ┌─────────────────────┐
       │  VOICE RESPONSE     │
       │  Text-to-Speech     │
       └─────────────────────┘

What makes the AI integration interesting?

* Local inference: Qwen 2.5 3B runs through Ollama.
* Intent understanding: Processes natural-language requests.
* Structured generation: Instructor and Pydantic help produce validated outputs.
* Command-based navigation: Uses a structured navigation command schema.
* Voice feedback: Browser speech synthesis delivers spoken responses.

<details>
<summary><strong>Explore the AI components</strong></summary>

Component	Responsibility
Qwen 2.5 3B	Language understanding
Ollama	Local LLM runtime
Instructor	Structured response generation
Pydantic	Schema validation
NavigationCommand	Navigation command structure
Web Speech API	Speech recognition and synthesis

</details>

🏗️ Architecture

ArogyaMitra uses a layered architecture connecting the frontend, backend, AI engine and database.

<details open>
<summary><strong>01 — Complete System Architecture</strong></summary>
                    AROGYAMITRA
                         │
             ┌───────────┴───────────┐
             ▼                       ▼
       USER INTERFACE           VOICE INPUT
             │                       │
             └───────────┬───────────┘
                         ▼
                  REACT FRONTEND
                         │
                         ▼
                   FASTAPI BACKEND
                         │
           ┌─────────────┼─────────────┐
           ▼             ▼             ▼
       AI SERVICES   APP SERVICES   AUTH SERVICES
           │             │             │
           ▼             │             │
        OLLAMA           │             │
           │             │             │
           ▼             │             │
       QWEN 2.5 3B       │             │
           │             │             │
           ▼             │             │
   INSTRUCTOR + PYDANTIC │             │
           │             │             │
           └─────────────┼─────────────┘
                         ▼
                    POSTGRESQL
                         │
                         ▼
                    SQLALCHEMY
</details>
<details>
<summary><strong>02 — Frontend Layer</strong></summary>

* React 19
* Vite
* Tailwind CSS
* i18next
* Web Speech API
* React-Leaflet

</details>
<details>
<summary><strong>03 — Backend Layer</strong></summary>

* Python
* FastAPI
* SQLAlchemy
* Pydantic
* Alembic
* PostgreSQL

</details>
<details>
<summary><strong>04 — AI Layer</strong></summary>

* Qwen 2.5 3B
* Ollama
* Instructor
* Structured LLM responses

</details>
<details>
<summary><strong>05 — Maps and Discovery</strong></summary>

* Leaflet
* OpenStreetMap
* Overpass API

</details>

⚙️ Technology Stack

Category	Technologies
Frontend	React 19, Vite, Tailwind CSS
Backend	Python, FastAPI
AI / LLM	Qwen 2.5 3B, Ollama
Structured AI	Instructor, Pydantic
Database	PostgreSQL
ORM	SQLAlchemy
Migrations	Alembic
Voice	Web Speech API
Internationalization	i18next
Mapping	Leaflet, OpenStreetMap

🚀 Quick Start

Prerequisites

* Python
* Node.js
* PostgreSQL
* Ollama

1. Clone the repository

git clone https://github.com/MALLAJOSYULA-KRISHNA-KOWSHIK/ArogyaMitra.git
cd ArogyaMitra

2. Download the AI model

ollama pull qwen2.5:3b

3. Configure environment variables

Create the backend and frontend environment files according to the project configuration.

Keep database credentials and other secrets out of version control.

4. Install dependencies

Install backend dependencies using the backend requirements file and frontend dependencies using its package configuration.

5. Start the application

Start PostgreSQL and Ollama, then launch the backend and frontend using the commands specified in their respective project directories.

🔐 Security & Privacy

* Local LLM inference using Ollama.
* Structured validation of generated AI responses.
* Database-backed application data.
* Environment-based configuration for sensitive values.

Offline considerations: Local inference does not mean every application feature works without internet. External map and facility discovery services may require connectivity.

🗺️ Roadmap

* [ ]	Improve multilingual voice recognition.
* [ ]	Expand regional language support.
* [ ]	Add offline speech recognition.
* [ ]	Improve conversation-aware context management.
* [ ]	Explore retrieval-augmented healthcare information.
* [ ]	Build multilingual AI evaluation benchmarks.
* [ ]	Improve fallback and error-handling workflows.

📚 Documentation

* Voice Navigation Guide
* GitHub Repository

⚠️ Disclaimer

ArogyaMitra is a healthcare assistance platform, not a medical diagnostic system. It does not replace qualified healthcare professionals or emergency medical services.

👨‍💻 Developer

M. Krishna Koushik

B.Tech Student | AI & Software Development

GitHub Profile

⸻

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=18&duration=3500&pause=1000&color=14B8A6&center=true&vCenter=true&width=600&lines=Technology+should+be+accessible+to+everyone.;Building+for+people%2C+not+just+platforms." alt="Closing message" />
</p>
<p align="center">
  <strong>Built with ❤️ to make healthcare interaction more accessible.</strong>
</p>