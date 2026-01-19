# SynthCollab 🎵

<div align="center">

![SynthCollab Banner](docs/banner.png)

**A Collaborative MIDI Composition Platform with AI-Powered Harmonization**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://reactjs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?logo=mongodb)](https://mongodb.com)

[Demo](#demo) • [Features](#features) • [Getting Started](#getting-started) • [Documentation](#documentation) • [Contributing](#contributing)

</div>

---

## 🎹 Overview

SynthCollab is a modern, real-time collaborative music composition platform that enables multiple users to create MIDI sequences together. Powered by AI harmonization through Claude, it provides intelligent suggestions for harmonies, chord progressions, and melody variations.

## ✨ Features

### 🎶 Multi-Track MIDI Editor
- Professional piano roll interface
- Real-time audio playback with Tone.js
- Multiple instrument types (synth, piano, bass, strings, pad, lead, pluck)
- Note velocity editing
- Snap-to-grid quantization

### 👥 Real-Time Collaboration
- Live cursor sharing and presence indicators
- Instant note synchronization
- Room-based collaboration with Socket.io
- In-app chat functionality

### 🤖 AI Harmonization
- **Harmony Generation**: Get AI-suggested harmony notes for your melodies
- **Chord Progressions**: Generate chord progressions based on mood and style
- **Melody Variations**: Create embellished, simplified, or inverted versions
- Powered by Claude AI (Anthropic)

### 💾 Project Management
- Cloud-based project storage with MongoDB
- Version history and auto-save
- Collaborate with team members
- Public/private project visibility

### 🎛️ Audio Export
- Export to MIDI (.mid)
- Export to WAV (with timidity)
- Export to MP3 (with ffmpeg)

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.x
- **MongoDB** (local or Atlas)
- **Claude API Key** (from [Anthropic](https://anthropic.com)) - optional for AI features
- **Docker** & **Docker Compose** (for containerized deployment)

### Quick Start (Local Development)

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/synthcollab.git
cd synthcollab
```

2. **Set up the backend**
```bash
cd server
cp .env.example .env
# Edit .env with your configuration
npm install
npm run dev
```

3. **Set up the frontend** (new terminal)
```bash
cd client
npm install
npm run dev
```

4. **Start MongoDB** (if not using Atlas)
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongo mongo:7

# Or use your local MongoDB installation
mongod
```

5. **Access the application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

### Docker Deployment

1. **Configure environment**
```bash
cp server/.env.example server/.env
# Edit server/.env with your API keys
```

2. **Build and run with Docker Compose**
```bash
docker-compose up -d
```

3. **Access the application**
- Application: http://localhost:3000

---

## 🔧 Configuration

### Environment Variables

Create a `.env` file in the `server` directory:

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/synthcollab

# JWT
JWT_SECRET=your-super-secret-jwt-key

# Claude API (for AI features)
CLAUDE_API_KEY=your-claude-api-key

# Client URL (for CORS)
CLIENT_URL=http://localhost:5173
```

---

## 📖 API Documentation

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout user |

### Projects

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | Get user's projects |
| POST | `/api/projects` | Create new project |
| GET | `/api/projects/:id` | Get project by ID |
| PUT | `/api/projects/:id` | Update project |
| DELETE | `/api/projects/:id` | Delete project |
| POST | `/api/projects/:id/invite` | Invite collaborator |

### Tracks

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tracks/:projectId` | Get all tracks for project |
| POST | `/api/tracks` | Create new track |
| PUT | `/api/tracks/:id` | Update track |
| DELETE | `/api/tracks/:id` | Delete track |
| PUT | `/api/tracks/:id/notes` | Batch update notes |

### AI

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/harmonize` | Get harmony suggestions |
| POST | `/api/ai/chords` | Get chord progressions |
| POST | `/api/ai/melody` | Get melody variations |
| POST | `/api/ai/apply` | Apply AI suggestion |

### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/export/midi` | Export as MIDI |
| POST | `/api/export/wav` | Export as WAV |
| POST | `/api/export/mp3` | Export as MP3 |

---

## 🎨 Tech Stack

### Frontend
- **React 18** - UI framework
- **Vite** - Build tool
- **Zustand** - State management
- **Tone.js** - Web Audio synthesis
- **Socket.io Client** - Real-time communication
- **Framer Motion** - Animations
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.io** - Real-time communication
- **JWT** - Authentication

### AI & Audio
- **Claude API** - AI harmonization
- **midi-writer-js** - MIDI generation
- **fluent-ffmpeg** - Audio conversion

---

## 🎵 Usage Guide

### Creating a Project
1. Click "New Project" on the dashboard
2. Set project name, BPM, and key
3. A default track will be created automatically

### Piano Roll Editor
- **Click** on the grid to add notes
- **Drag** notes to move them
- **Drag right edge** to resize notes
- **Right-click** to delete notes
- **Shift+click** to add to selection

### Using AI Features
1. Add some notes to a track
2. Open the AI Assistant panel
3. Choose Harmony, Chords, or Melody
4. Click generate to get suggestions
5. Preview and apply to your project

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| Space | Play/Pause |
| Enter | Stop |
| Ctrl+C | Copy selected notes |
| Ctrl+V | Paste notes |
| Delete | Delete selected notes |
| ↑/↓ | Transpose selection |

---

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [Tone.js](https://tonejs.github.io/) for the amazing Web Audio library
- [Anthropic](https://anthropic.com) for the Claude AI API
- [Socket.io](https://socket.io/) for real-time capabilities
- All our contributors and users!

---

<div align="center">

**Made with ❤️ for musicians everywhere**

[⬆ Back to Top](#synthcollab-)

</div>
