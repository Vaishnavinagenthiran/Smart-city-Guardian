const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '/')));

// WebSocket Server
const wss = new WebSocket.Server({ server, path: '/ws' });

// Store connected clients with their user data
const clients = new Map();
const authorities = new Map();
const issues = new Map();
const sosAlerts = new Map();

// Emergency contacts and user data
const emergencyContacts = new Map();
const userProfiles = new Map();

// Real-time data stores
let issueIdCounter = 1;
let sosIdCounter = 1;

// Simulated real-time city data
const cityData = {
    trafficLights: [
        { id: 1, location: 'Main St & 1st Ave', status: 'working', efficiency: 85 },
        { id: 2, location: 'Park Ave & 5th St', status: 'malfunction', efficiency: 0 },
        { id: 3, location: 'Downtown Square', status: 'working', efficiency: 92 }
    ],
    roadConditions: [
        { id: 1, location: 'Highway 101', condition: 'good', issues: [] },
        { id: 2, location: 'Main Street', condition: 'poor', issues: ['potholes'] },
        { id: 3, location: 'Park Avenue', condition: 'fair', issues: ['minor_cracks'] }
    ],
    safetyZones: [
        { id: 1, area: 'Downtown', safetyLevel: 'high', lighting: 'excellent' },
        { id: 2, area: 'Industrial', safetyLevel: 'medium', lighting: 'good' },
        { id: 3, area: 'Residential', safetyLevel: 'high', lighting: 'good' }
    ]
};

// WebSocket connection handler
wss.on('connection', (ws, request) => {
    console.log('New WebSocket connection established');

    // Send initial city data
    ws.send(JSON.stringify({
        type: 'INITIAL_DATA',
        data: {
            cityData,
            timestamp: Date.now()
        }
    }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            handleWebSocketMessage(ws, data);
        } catch (error) {
            console.error('Error parsing WebSocket message:', error);
            ws.send(JSON.stringify({
                type: 'ERROR',
                message: 'Invalid message format'
            }));
        }
    });

    ws.on('close', () => {
        // Remove client from all maps
        for (const [clientId, client] of clients.entries()) {
            if (client.ws === ws) {
                clients.delete(clientId);
                break;
            }
        }
        for (const [authId, auth] of authorities.entries()) {
            if (auth.ws === ws) {
                authorities.delete(authId);
                break;
            }
        }
        console.log('WebSocket connection closed');
    });
});

// Handle WebSocket messages
function handleWebSocketMessage(ws, data) {
    switch (data.type) {
        case 'REGISTER_USER':
            registerUser(ws, data);
            break;
        case 'REGISTER_AUTHORITY':
            registerAuthority(ws, data);
            break;
        case 'REPORT_ISSUE':
            handleIssueReport(ws, data);
            break;
        case 'SOS_ALERT':
            handleSOSAlert(ws, data);
            break;
        case 'UPDATE_ISSUE_STATUS':
            updateIssueStatus(ws, data);
            break;
        case 'GET_SAFE_ROUTE':
            calculateSafeRoute(ws, data);
            break;
        case 'SUBSCRIBE_LOCATION_UPDATES':
            subscribeToLocationUpdates(ws, data);
            break;
        default:
            ws.send(JSON.stringify({
                type: 'ERROR',
                message: 'Unknown message type'
            }));
    }
}

// Register a citizen user
function registerUser(ws, data) {
    const userId = data.userId || generateId();
    clients.set(userId, {
        ws,
        type: 'citizen',
        userId,
        location: data.location,
        profile: data.profile
    });

    ws.send(JSON.stringify({
        type: 'USER_REGISTERED',
        userId,
        timestamp: Date.now()
    }));

    console.log(`Citizen user registered: ${userId}`);
}

// Register an authority user
function registerAuthority(ws, data) {
    const authId = data.authId || generateId();
    authorities.set(authId, {
        ws,
        type: 'authority',
        authId,
        department: data.department,
        jurisdiction: data.jurisdiction
    });

    ws.send(JSON.stringify({
        type: 'AUTHORITY_REGISTERED',
        authId,
        timestamp: Date.now()
    }));

    console.log(`Authority registered: ${authId} - ${data.department}`);
}

// Handle issue reports with real-time processing
function handleIssueReport(ws, data) {
    const issueId = issueIdCounter++;
    const issue = {
        id: issueId,
        ...data.issue,
        timestamp: Date.now(),
        status: 'pending',
        priority: calculatePriority(data.issue),
        assignedTo: null,
        aiAnalysis: performAIAnalysis(data.issue)
    };

    issues.set(issueId, issue);

    // Notify the reporter
    ws.send(JSON.stringify({
        type: 'ISSUE_REPORTED',
        issueId,
        status: 'received',
        estimatedResolution: calculateResolutionTime(issue),
        timestamp: Date.now()
    }));

    // Notify relevant authorities in real-time
    notifyRelevantAuthorities(issue);

    // Broadcast to nearby citizens
    broadcastToNearbyUsers(issue, 'NEARBY_ISSUE_REPORTED');

    // Simulate AI processing
    setTimeout(() => {
        issue.aiAnalysis.completed = true;
        issue.priority = issue.aiAnalysis.recommendedPriority;

        // Update all connected clients
        broadcastIssueUpdate(issue);

        // Auto-assign to appropriate department
        autoAssignIssue(issue);
    }, 2000);

    console.log(`New issue reported: ${issueId} - ${issue.type}`);
}

// Handle SOS alerts with immediate response
function handleSOSAlert(ws, data) {
    const sosId = sosIdCounter++;
    const alert = {
        id: sosId,
        userId: data.userId,
        location: data.location,
        timestamp: Date.now(),
        status: 'active',
        type: 'emergency',
        responseTime: null
    };

    sosAlerts.set(sosId, alert);

    // Immediate response to user
    ws.send(JSON.stringify({
        type: 'SOS_ACTIVATED',
        sosId,
        status: 'emergency_services_notified',
        estimatedArrival: '5-8 minutes',
        timestamp: Date.now()
    }));

    // Notify all authorities immediately
    authorities.forEach((authority) => {
        authority.ws.send(JSON.stringify({
            type: 'EMERGENCY_ALERT',
            alert,
            priority: 'CRITICAL'
        }));
    });

    // Notify emergency contacts
    notifyEmergencyContacts(data.userId, alert);

    // Broadcast to nearby users for safety awareness
    broadcastToNearbyUsers(alert, 'EMERGENCY_IN_AREA', 1000); // 1km radius

    console.log(`SOS Alert activated: ${sosId} at ${alert.location.lat}, ${alert.location.lng}`);
}

// Calculate safe routes with real-time data
function calculateSafeRoute(ws, data) {
    const { from, to, preferences } = data;

    // Simulate AI route calculation with real-time safety data
    setTimeout(() => {
        const route = {
            routeId: generateId(),
            from,
            to,
            distance: calculateDistance(from, to),
            estimatedTime: calculateTravelTime(from, to),
            safetyScore: 85,
            features: {
                wellLit: preferences.wellLit,
                busyAreas: preferences.busyAreas,
                avoidUnsafeZones: preferences.avoidUnsafeAreas
            },
            waypoints: generateSafeWaypoints(from, to),
            alerts: getCurrentRouteAlerts(from, to),
            realTimeUpdates: true
        };

        ws.send(JSON.stringify({
            type: 'SAFE_ROUTE_CALCULATED',
            route,
            timestamp: Date.now()
        }));

        // Subscribe user to real-time route updates
        subscribeToRouteUpdates(ws, route);
    }, 1500);
}

// Notify relevant authorities based on issue type and location
function notifyRelevantAuthorities(issue) {
    const relevantDepartments = getDepartmentsByIssueType(issue.type);

    authorities.forEach((authority) => {
        if (relevantDepartments.includes(authority.department) && 
            isInJurisdiction(issue.location, authority.jurisdiction)) {

            authority.ws.send(JSON.stringify({
                type: 'NEW_ISSUE_ASSIGNED',
                issue,
                priority: issue.priority,
                timestamp: Date.now()
            }));
        }
    });
}

// Broadcast updates to nearby users
function broadcastToNearbyUsers(data, eventType, radiusMeters = 500) {
    clients.forEach((client) => {
        if (client.location && isWithinRadius(data.location, client.location, radiusMeters)) {
            client.ws.send(JSON.stringify({
                type: eventType,
                data,
                timestamp: Date.now()
            }));
        }
    });
}

// Update issue status and notify all stakeholders
function updateIssueStatus(ws, data) {
    const { issueId, status, notes, estimatedCompletion } = data;
    const issue = issues.get(issueId);

    if (!issue) {
        ws.send(JSON.stringify({
            type: 'ERROR',
            message: 'Issue not found'
        }));
        return;
    }

    issue.status = status;
    issue.lastUpdate = Date.now();
    if (notes) issue.notes = notes;
    if (estimatedCompletion) issue.estimatedCompletion = estimatedCompletion;

    // Notify the original reporter
    const reporter = findUserByIssue(issueId);
    if (reporter) {
        reporter.ws.send(JSON.stringify({
            type: 'ISSUE_STATUS_UPDATE',
            issueId,
            status,
            notes,
            timestamp: Date.now()
        }));
    }

    // Broadcast to all connected clients
    broadcastIssueUpdate(issue);

    console.log(`Issue ${issueId} status updated to: ${status}`);
}

// AI Analysis simulation
function performAIAnalysis(issue) {
    return {
        completed: false,
        confidence: Math.random() * 0.3 + 0.7, // 70-100% confidence
        recommendedPriority: calculatePriority(issue),
        estimatedCost: estimateCost(issue),
        similarIssues: findSimilarIssues(issue),
        recommendedDepartment: getDepartmentsByIssueType(issue.type)[0]
    };
}

// Utility functions
function calculatePriority(issue) {
    const priorityScores = {
        'traffic': 0.8,
        'road': 0.7,
        'safety': 0.9,
        'lighting': 0.6,
        'utilities': 0.75
    };

    const baseScore = priorityScores[issue.type] || 0.5;
    const urgencyMultiplier = issue.priority === 'critical' ? 1.5 : 
                             issue.priority === 'high' ? 1.2 : 1.0;

    return Math.min(baseScore * urgencyMultiplier, 1.0);
}

function calculateDistance(from, to) {
    // Simplified distance calculation
    const lat1 = from.lat * Math.PI / 180;
    const lat2 = to.lat * Math.PI / 180;
    const deltaLat = (to.lat - from.lat) * Math.PI / 180;
    const deltaLng = (to.lng - from.lng) * Math.PI / 180;

    const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
              Math.cos(lat1) * Math.cos(lat2) *
              Math.sin(deltaLng/2) * Math.sin(deltaLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return 6371000 * c; // Earth's radius in meters
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function isWithinRadius(location1, location2, radiusMeters) {
    const distance = calculateDistance(location1, location2);
    return distance <= radiusMeters;
}

function getDepartmentsByIssueType(type) {
    const departments = {
        'road': ['Public Works', 'Transportation'],
        'traffic': ['Transportation', 'Traffic Management'],
        'safety': ['Police', 'Public Safety'],
        'lighting': ['Public Works', 'Utilities'],
        'utilities': ['Utilities', 'Public Works']
    };
    return departments[type] || ['General Services'];
}

// HTTP Routes for REST API fallback
app.get('/api/issues', (req, res) => {
    const issuesList = Array.from(issues.values());
    res.json({
        issues: issuesList,
        total: issuesList.length,
        timestamp: Date.now()
    });
});

app.get('/api/city-data', (req, res) => {
    res.json({
        data: cityData,
        timestamp: Date.now()
    });
});

app.post('/api/emergency', (req, res) => {
    const { location, userId } = req.body;

    // Handle emergency via HTTP as fallback
    const sosId = sosIdCounter++;
    const alert = {
        id: sosId,
        userId,
        location,
        timestamp: Date.now(),
        status: 'active'
    };

    sosAlerts.set(sosId, alert);

    res.json({
        sosId,
        status: 'emergency_services_notified',
        timestamp: Date.now()
    });
});

// Server-Sent Events endpoint for browsers that don't support WebSocket
app.get('/api/events', (req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*'
    });

    const clientId = generateId();

    // Send initial connection event
    res.write(`data: ${JSON.stringify({
        type: 'CONNECTED',
        clientId,
        timestamp: Date.now()
    })}\n\n`);

    // Send periodic city updates
    const interval = setInterval(() => {
        res.write(`data: ${JSON.stringify({
            type: 'CITY_UPDATE',
            data: generateRealTimeCityUpdate(),
            timestamp: Date.now()
        })}\n\n`);
    }, 5000);

    req.on('close', () => {
        clearInterval(interval);
        console.log(`SSE client ${clientId} disconnected`);
    });
});

// Generate real-time city updates
function generateRealTimeCityUpdate() {
    return {
        activeIssues: issues.size,
        resolvedToday: Math.floor(Math.random() * 20) + 5,
        emergencyAlerts: sosAlerts.size,
        trafficEfficiency: Math.floor(Math.random() * 15) + 85,
        safetyIndex: Math.floor(Math.random() * 10) + 90
    };
}

// Start the server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Smart City Real-Time Server running on port ${PORT}`);
    console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
    console.log(`HTTP API: http://localhost:${PORT}/api`);
    console.log(`SSE endpoint: http://localhost:${PORT}/api/events`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

module.exports = { app, server, wss };