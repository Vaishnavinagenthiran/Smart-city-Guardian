
# 🚀 Quick Start Guide

## Prerequisites
- Node.js 14+ and npm installed
- Modern web browser (Chrome, Firefox, Safari, Edge)

## Installation & Launch

### Option 1: Automated Setup (Recommended)

**Windows:**
```
double-click deploy.bat
```

**macOS/Linux:**
```bash
chmod +x deploy.sh
./deploy.sh
```

### Option 2: Manual Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open the app:**
   - Open `index.html` in your browser
   - Or visit: `http://localhost:8080/index.html` (if using HTTP server)

## What You'll See

✅ **Real-time connection status** in bottom-right corner
✅ **Live city statistics** updating automatically  
✅ **Instant issue reporting** with AI processing
✅ **Emergency SOS system** with location sharing
✅ **Smart route planning** with safety data
✅ **Authority dashboard** with live issue management

## Testing Real-Time Features

1. **Report an Issue:**
   - Go to "Report Issue" section
   - Fill out the form
   - Watch for instant AI analysis and status updates

2. **Emergency SOS:**
   - Click the red "SOS" button
   - See immediate emergency response simulation

3. **Safe Routes:**
   - Go to "Safety Hub"
   - Enter a destination in Route Planner
   - Get AI-powered safe route with real-time data

4. **Authority View:**
   - Switch to "Authority View" in Dashboard
   - See live issue feed with real-time priorities

## Architecture

- **Frontend:** Vanilla HTML/CSS/JS with WebSocket client
- **Backend:** Node.js with Express and WebSocket server
- **Real-time:** WebSocket primary, SSE fallback
- **Offline:** Service Worker with caching
- **AI Simulation:** Smart categorization and route optimization

## Production Deployment

See README.md for complete deployment options including:
- Cloud platforms (Heroku, Railway)
- Docker containers
- Nginx reverse proxy
- SSL/HTTPS setup
- Database integration
