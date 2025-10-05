// Enhanced Real-Time Smart City Platform
// WebSocket and SSE integration for real-time functionality

class SmartCityRealTime {
    constructor() {
        this.ws = null;
        this.eventSource = null;
        this.userId = this.generateId();
        this.isConnected = false;
        this.connectionRetries = 0;
        this.maxRetries = 5;
        this.subscriptions = new Map();
        this.messageQueue = [];

        this.init();
    }

    init() {
        this.connectWebSocket();
        this.setupFallbackSSE();
        this.setupEventListeners();
        this.startHeartbeat();
    }

    // WebSocket Connection Management
    connectWebSocket() {
        try {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${window.location.hostname}:3001/ws`;

            this.ws = new WebSocket(wsUrl);

            this.ws.onopen = () => {
                console.log('🔌 WebSocket connected');
                this.isConnected = true;
                this.connectionRetries = 0;
                this.showNotification('Connected to real-time services', 'success');

                // Register user
                this.sendMessage({
                    type: 'REGISTER_USER',
                    userId: this.userId,
                    location: currentLocation,
                    profile: this.getUserProfile()
                });

                // Process queued messages
                this.processMessageQueue();
            };

            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleRealtimeMessage(data);
                } catch (error) {
                    console.error('Error parsing WebSocket message:', error);
                }
            };

            this.ws.onclose = () => {
                console.log('🔌 WebSocket disconnected');
                this.isConnected = false;
                this.handleDisconnection();
            };

            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.showNotification('Connection error occurred', 'error');
            };

        } catch (error) {
            console.error('Failed to create WebSocket:', error);
            this.setupFallbackSSE();
        }
    }

    // Server-Sent Events fallback
    setupFallbackSSE() {
        if (this.isConnected) return;

        try {
            this.eventSource = new EventSource('http://localhost:3001/api/events');

            this.eventSource.onopen = () => {
                console.log('📡 SSE connected (fallback mode)');
                this.showNotification('Connected via fallback mode', 'info');
            };

            this.eventSource.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleRealtimeMessage(data);
                } catch (error) {
                    console.error('Error parsing SSE message:', error);
                }
            };

            this.eventSource.onerror = () => {
                console.error('SSE connection error');
                this.eventSource.close();
            };

        } catch (error) {
            console.error('SSE not available:', error);
        }
    }

    // Handle real-time messages
    handleRealtimeMessage(data) {
        switch (data.type) {
            case 'INITIAL_DATA':
                this.updateCityData(data.data);
                break;

            case 'USER_REGISTERED':
                console.log('User registered:', data.userId);
                this.startLocationSharing();
                break;

            case 'ISSUE_REPORTED':
                this.handleIssueConfirmation(data);
                break;

            case 'ISSUE_STATUS_UPDATE':
                this.handleIssueUpdate(data);
                break;

            case 'SOS_ACTIVATED':
                this.handleSOSResponse(data);
                break;

            case 'EMERGENCY_ALERT':
                this.handleEmergencyAlert(data);
                break;

            case 'NEARBY_ISSUE_REPORTED':
                this.handleNearbyIssue(data);
                break;

            case 'EMERGENCY_IN_AREA':
                this.handleEmergencyInArea(data);
                break;

            case 'SAFE_ROUTE_CALCULATED':
                this.displaySafeRoute(data.route);
                break;

            case 'CITY_UPDATE':
                this.updateCityStats(data.data);
                break;

            case 'TRAFFIC_UPDATE':
                this.updateTrafficInfo(data.data);
                break;

            case 'SAFETY_ALERT':
                this.showSafetyAlert(data);
                break;

            default:
                console.log('Unhandled message type:', data.type);
        }
    }

    // Send messages with queuing for offline scenarios
    sendMessage(message) {
        if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        } else {
            // Queue message for when connection is restored
            this.messageQueue.push(message);
            this.showNotification('Message queued - will send when connected', 'warning');
        }
    }

    // Process queued messages
    processMessageQueue() {
        while (this.messageQueue.length > 0) {
            const message = this.messageQueue.shift();
            this.ws.send(JSON.stringify(message));
        }
    }

    // Real-time issue reporting
    reportIssueRealtime(issueData) {
        const message = {
            type: 'REPORT_ISSUE',
            userId: this.userId,
            issue: {
                ...issueData,
                location: currentLocation,
                timestamp: Date.now(),
                reporterLocation: currentLocation
            }
        };

        this.sendMessage(message);
        this.showNotification('Issue report sent - processing...', 'info');
    }

    // Real-time SOS activation
    activateSOSRealtime(emergencyData = {}) {
        const message = {
            type: 'SOS_ALERT',
            userId: this.userId,
            location: currentLocation,
            emergencyType: emergencyData.type || 'general',
            additionalInfo: emergencyData.info || '',
            timestamp: Date.now()
        };

        this.sendMessage(message);
        this.showNotification('SOS Alert sent! Emergency services notified.', 'error');

        // Start location tracking for emergency
        this.startEmergencyTracking();
    }

    // Real-time safe route calculation
    calculateSafeRouteRealtime(from, to, preferences = {}) {
        const message = {
            type: 'GET_SAFE_ROUTE',
            userId: this.userId,
            from: from || currentLocation,
            to,
            preferences: {
                wellLit: preferences.wellLit ?? true,
                busyAreas: preferences.busyAreas ?? true,
                avoidUnsafeAreas: preferences.avoidUnsafeAreas ?? true,
                realTimeUpdates: true
            },
            timestamp: Date.now()
        };

        this.sendMessage(message);
        this.showNotification('Calculating safe route...', 'info');
    }

    // Handle issue confirmation
    handleIssueConfirmation(data) {
        const notification = `Issue #${data.issueId} received! Estimated resolution: ${data.estimatedResolution}`;
        this.showNotification(notification, 'success');

        // Update UI with issue tracking info
        this.addIssueTracker(data);
        this.updateDashboardStats();
    }

    // Handle issue updates
    handleIssueUpdate(data) {
        const statusText = this.getStatusText(data.status);
        const notification = `Issue #${data.issueId}: ${statusText}`;
        this.showNotification(notification, 'info');

        // Update issue tracker in UI
        this.updateIssueTracker(data);
    }

    // Handle SOS response
    handleSOSResponse(data) {
        const notification = `SOS #${data.sosId}: Emergency services notified! ETA: ${data.estimatedArrival}`;
        this.showNotification(notification, 'success');

        // Show SOS tracking interface
        this.showSOSTracker(data);
    }

    // Handle emergency alerts
    handleEmergencyAlert(data) {
        const alert = data.alert;
        const distance = this.calculateDistance(currentLocation, alert.location);
        const notification = `🚨 Emergency Alert: ${alert.type} nearby (${Math.round(distance)}m away)`;

        this.showEmergencyNotification(notification, alert);
    }

    // Handle nearby issues
    handleNearbyIssue(data) {
        const issue = data.data;
        const notification = `New issue reported nearby: ${issue.type} on ${issue.locationText}`;
        this.showNotification(notification, 'warning');

        // Add to nearby issues list
        this.addNearbyIssue(issue);
    }

    // Start location sharing for real-time features
    startLocationSharing() {
        if (!navigator.geolocation) return;

        const options = {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 30000
        };

        // Share location every 30 seconds
        this.locationWatcher = navigator.geolocation.watchPosition(
            (position) => {
                currentLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: Date.now()
                };

                // Send location update
                this.sendMessage({
                    type: 'LOCATION_UPDATE',
                    userId: this.userId,
                    location: currentLocation
                });
            },
            (error) => {
                console.error('Location sharing error:', error);
            },
            options
        );
    }

    // Emergency tracking with high frequency updates
    startEmergencyTracking() {
        if (!navigator.geolocation) return;

        const options = {
            enableHighAccuracy: true,
            timeout: 3000,
            maximumAge: 5000
        };

        // High-frequency location updates during emergency
        this.emergencyWatcher = navigator.geolocation.watchPosition(
            (position) => {
                const emergencyLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: Date.now(),
                    emergency: true
                };

                this.sendMessage({
                    type: 'EMERGENCY_LOCATION_UPDATE',
                    userId: this.userId,
                    location: emergencyLocation
                });
            },
            (error) => {
                console.error('Emergency tracking error:', error);
            },
            options
        );
    }

    // Display safe route with real-time updates
    displaySafeRoute(route) {
        const routeContainer = document.getElementById('routeMap');
        if (!routeContainer) return;

        routeContainer.innerHTML = `
            <div class="real-time-route">
                <div class="route-header">
                    <h4>Safe Route Found</h4>
                    <div class="route-stats">
                        <span class="safety-score">Safety: ${route.safetyScore}%</span>
                        <span class="route-distance">${(route.distance/1000).toFixed(1)}km</span>
                        <span class="route-time">${route.estimatedTime} min</span>
                    </div>
                </div>
                <div class="route-features">
                    ${route.features.wellLit ? '<span class="feature-tag">Well-lit</span>' : ''}
                    ${route.features.busyAreas ? '<span class="feature-tag">Busy areas</span>' : ''}
                    ${route.features.avoidUnsafeZones ? '<span class="feature-tag">Safe zones</span>' : ''}
                </div>
                <div class="route-alerts">
                    ${route.alerts.map(alert => `
                        <div class="route-alert ${alert.type}">
                            <i class="fas fa-${this.getAlertIcon(alert.type)}"></i>
                            ${alert.message}
                        </div>
                    `).join('')}
                </div>
                <div class="real-time-indicator">
                    <i class="fas fa-wifi pulse"></i>
                    Real-time updates active
                </div>
            </div>
        `;

        this.showNotification('Safe route calculated with real-time data!', 'success');
    }

    // Update city statistics in real-time
    updateCityStats(stats) {
        // Update dashboard elements if they exist
        const elements = {
            activeIssues: document.querySelector('[data-stat="active-issues"]'),
            resolvedToday: document.querySelector('[data-stat="resolved-today"]'),
            emergencyAlerts: document.querySelector('[data-stat="emergency-alerts"]'),
            trafficEfficiency: document.querySelector('[data-stat="traffic-efficiency"]'),
            safetyIndex: document.querySelector('[data-stat="safety-index"]')
        };

        Object.entries(stats).forEach(([key, value]) => {
            if (elements[key]) {
                elements[key].textContent = value;
                // Add animation class
                elements[key].classList.add('stat-updated');
                setTimeout(() => elements[key].classList.remove('stat-updated'), 1000);
            }
        });
    }

    // Connection management
    handleDisconnection() {
        this.showNotification('Connection lost. Attempting to reconnect...', 'warning');

        if (this.connectionRetries < this.maxRetries) {
            this.connectionRetries++;
            setTimeout(() => {
                console.log(`Reconnection attempt ${this.connectionRetries}`);
                this.connectWebSocket();
            }, Math.pow(2, this.connectionRetries) * 1000); // Exponential backoff
        } else {
            this.showNotification('Unable to connect. Using offline mode.', 'error');
            this.setupFallbackSSE();
        }
    }

    // Heartbeat to keep connection alive
    startHeartbeat() {
        setInterval(() => {
            if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
                this.sendMessage({ type: 'HEARTBEAT', timestamp: Date.now() });
            }
        }, 30000); // Every 30 seconds
    }

    // Utility methods
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    getUserProfile() {
        return {
            id: this.userId,
            type: 'citizen',
            preferences: this.getStoredPreferences()
        };
    }

    getStoredPreferences() {
        const stored = localStorage.getItem('userPreferences');
        return stored ? JSON.parse(stored) : {
            notifications: true,
            locationSharing: true,
            emergencyContacts: true
        };
    }

    calculateDistance(pos1, pos2) {
        if (!pos1 || !pos2) return 0;

        const R = 6371000; // Earth's radius in meters
        const dLat = (pos2.lat - pos1.lat) * Math.PI / 180;
        const dLon = (pos2.lng - pos1.lng) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(pos1.lat * Math.PI / 180) * Math.cos(pos2.lat * Math.PI / 180) *
                  Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }

    getStatusText(status) {
        const statusMap = {
            'pending': 'Pending Review',
            'assigned': 'Assigned to Department',
            'in_progress': 'In Progress',
            'resolved': 'Resolved',
            'closed': 'Closed'
        };
        return statusMap[status] || status;
    }

    getAlertIcon(alertType) {
        const iconMap = {
            'construction': 'hard-hat',
            'traffic': 'car',
            'safety': 'shield-alt',
            'weather': 'cloud-rain'
        };
        return iconMap[alertType] || 'info-circle';
    }

    // Enhanced notification system
    showNotification(message, type = 'info', persistent = false) {
        const notification = document.createElement('div');
        notification.className = `real-time-notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${this.getNotificationIcon(type)}"></i>
                <span class="notification-message">${message}</span>
                <span class="notification-time">${new Date().toLocaleTimeString()}</span>
                ${persistent ? '' : '<button class="notification-close">&times;</button>'}
            </div>
        `;

        // Add real-time styling
        notification.style.cssText = `
            position: fixed;
            top: 100px;
            right: 20px;
            background: var(--background);
            border: 1px solid var(--border);
            border-left: 4px solid ${this.getNotificationColor(type)};
            border-radius: 0.5rem;
            padding: 1rem;
            box-shadow: var(--shadow-lg);
            z-index: 1002;
            max-width: 400px;
            animation: slideInRight 0.3s ease, pulse 2s infinite;
            margin-bottom: 10px;
        `;

        document.body.appendChild(notification);

        // Auto-remove after delay unless persistent
        if (!persistent) {
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.style.animation = 'slideOutRight 0.3s ease';
                    setTimeout(() => {
                        if (notification.parentNode) {
                            notification.parentNode.removeChild(notification);
                        }
                    }, 300);
                }
            }, type === 'error' ? 10000 : 5000);
        }

        // Close button handler
        const closeBtn = notification.querySelector('.notification-close');
        if (closeBtn) {
            closeBtn.onclick = () => {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            };
        }
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-triangle',
            warning: 'exclamation-circle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    getNotificationColor(type) {
        const colors = {
            success: 'var(--success-color)',
            error: 'var(--error-color)',
            warning: 'var(--warning-color)',
            info: 'var(--primary-color)'
        };
        return colors[type] || 'var(--primary-color)';
    }

    // Cleanup method
    disconnect() {
        if (this.ws) {
            this.ws.close();
        }
        if (this.eventSource) {
            this.eventSource.close();
        }
        if (this.locationWatcher) {
            navigator.geolocation.clearWatch(this.locationWatcher);
        }
        if (this.emergencyWatcher) {
            navigator.geolocation.clearWatch(this.emergencyWatcher);
        }
    }
}

// Initialize real-time features
let realTimeSystem;

// Enhanced event listeners for real-time features
document.addEventListener('DOMContentLoaded', function() {
    // Initialize real-time system
    realTimeSystem = new SmartCityRealTime();

    // Initialize original app
    initializeApp();
    setupEventListeners();
    updateDashboardStats();
    loadEmergencyContacts();

    // Setup real-time enhancements
    setupRealtimeEnhancements();
});

function setupRealtimeEnhancements() {
    // Enhanced issue form with real-time processing
    const issueForm = document.getElementById('issueForm');
    if (issueForm) {
        issueForm.addEventListener('submit', function(e) {
            e.preventDefault();

            const issueData = {
                type: document.getElementById('issueType').value,
                description: document.getElementById('description').value,
                priority: document.getElementById('priority').value,
                locationText: document.getElementById('locationInput').value,
                photos: Array.from(document.querySelectorAll('#mediaPreview img')).map(img => img.src),
                timestamp: Date.now()
            };

            // Send via real-time system
            realTimeSystem.reportIssueRealtime(issueData);

            // Reset form
            issueForm.reset();
            document.getElementById('mediaPreview').innerHTML = '';
            document.getElementById('locationInput').value = '';
        });
    }

    // Enhanced SOS with real-time alerts
    const sosButtons = document.querySelectorAll('#sosBtn, #mainSosBtn');
    sosButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            realTimeSystem.activateSOSRealtime({
                type: 'general_emergency',
                info: 'SOS button pressed'
            });
        });
    });

    // Real-time safe route calculation
    const calculateRouteBtn = document.getElementById('calculateRoute');
    if (calculateRouteBtn) {
        calculateRouteBtn.addEventListener('click', function() {
            const fromInput = document.getElementById('routeFrom');
            const toInput = document.getElementById('routeTo');
            const preferences = {
                wellLit: document.getElementById('wellLitRoute').checked,
                busyAreas: document.getElementById('busyAreas').checked,
                avoidUnsafeAreas: document.getElementById('avoidUnsafeAreas').checked
            };

            if (!toInput.value.trim()) {
                realTimeSystem.showNotification('Please enter a destination.', 'error');
                return;
            }

            const from = fromInput.value.trim() ? 
                parseLocationString(fromInput.value) : currentLocation;
            const to = parseLocationString(toInput.value);

            realTimeSystem.calculateSafeRouteRealtime(from, to, preferences);
        });
    }

    // Add real-time connection status indicator
    addConnectionStatusIndicator();
}

function addConnectionStatusIndicator() {
    const indicator = document.createElement('div');
    indicator.id = 'connection-status';
    indicator.innerHTML = `
        <div class="connection-indicator">
            <i class="fas fa-wifi"></i>
            <span>Real-time</span>
        </div>
    `;

    indicator.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: var(--success-color);
        color: white;
        padding: 0.5rem 1rem;
        border-radius: 2rem;
        font-size: 0.875rem;
        z-index: 1000;
        box-shadow: var(--shadow);
        animation: pulse 2s infinite;
    `;

    document.body.appendChild(indicator);

    // Update indicator based on connection status
    setInterval(() => {
        const isConnected = realTimeSystem && realTimeSystem.isConnected;
        indicator.style.background = isConnected ? 'var(--success-color)' : 'var(--error-color)';
        indicator.querySelector('span').textContent = isConnected ? 'Real-time' : 'Offline';
        indicator.querySelector('i').className = isConnected ? 'fas fa-wifi' : 'fas fa-wifi-slash';
    }, 1000);
}

function parseLocationString(locationStr) {
    // Simple location parsing - in production, would use geocoding
    const coords = locationStr.match(/(-?\d+\.?\d*),\s*(-?\d+\.?\d*)/);
    if (coords) {
        return {
            lat: parseFloat(coords[1]),
            lng: parseFloat(coords[2])
        };
    }
    // Return default location if parsing fails
    return { lat: 40.7589, lng: -73.9851 }; // NYC coordinates as fallback
}

// Add real-time styles
const realtimeStyles = document.createElement('style');
realtimeStyles.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }

    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }

    @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.7; }
        100% { opacity: 1; }
    }

    .real-time-notification {
        border-left-width: 4px !important;
        position: relative;
        overflow: hidden;
    }

    .real-time-notification::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: linear-gradient(90deg, transparent, var(--primary-color), transparent);
        animation: shimmer 2s infinite;
    }

    @keyframes shimmer {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(100%); }
    }

    .notification-content {
        display: flex;
        align-items: center;
        gap: 0.75rem;
    }

    .notification-time {
        margin-left: auto;
        font-size: 0.75rem;
        opacity: 0.7;
    }

    .notification-close {
        background: none;
        border: none;
        font-size: 1.2rem;
        cursor: pointer;
        opacity: 0.7;
        margin-left: 0.5rem;
    }

    .stat-updated {
        animation: highlight 1s ease;
    }

    @keyframes highlight {
        0% { background: var(--primary-color); color: white; }
        100% { background: transparent; color: inherit; }
    }

    .real-time-route {
        padding: 1rem;
        border: 1px solid var(--border);
        border-radius: 0.5rem;
        background: var(--background);
    }

    .route-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
    }

    .route-stats {
        display: flex;
        gap: 1rem;
    }

    .route-stats span {
        padding: 0.25rem 0.5rem;
        background: var(--surface);
        border-radius: 0.25rem;
        font-size: 0.875rem;
    }

    .safety-score {
        background: var(--success-color) !important;
        color: white !important;
    }

    .route-features {
        display: flex;
        gap: 0.5rem;
        margin-bottom: 1rem;
    }

    .feature-tag {
        padding: 0.25rem 0.5rem;
        background: var(--primary-color);
        color: white;
        border-radius: 1rem;
        font-size: 0.75rem;
    }

    .route-alert {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem;
        margin: 0.25rem 0;
        border-radius: 0.25rem;
        font-size: 0.875rem;
    }

    .route-alert.construction {
        background: var(--warning-color);
        color: white;
    }

    .route-alert.traffic {
        background: var(--error-color);
        color: white;
    }

    .real-time-indicator {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-top: 1rem;
        padding: 0.5rem;
        background: var(--success-color);
        color: white;
        border-radius: 0.25rem;
        font-size: 0.875rem;
    }

    .real-time-indicator i {
        animation: pulse 2s infinite;
    }

    .connection-indicator {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
`;
document.head.appendChild(realtimeStyles);

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (realTimeSystem) {
        realTimeSystem.disconnect();
    }
});