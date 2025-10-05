// Global Variables
let currentLocation = null;
let mediaRecorder = null;
let recordedChunks = [];
let recordingTimer = null;
let recordingSeconds = 0;
let userReports = JSON.parse(localStorage.getItem('userReports')) || [];
let emergencyContacts = JSON.parse(localStorage.getItem('emergencyContacts')) || [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    updateDashboardStats();
    loadEmergencyContacts();
});

// Initialize application
function initializeApp() {
    // Set default section
    showSection('home');
    
    // Initialize geolocation if available
    if (navigator.geolocation) {
        getCurrentLocation();
    }
    
    // Initialize sample data for demo
    initializeSampleData();
}

// Set up event listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('href').substring(1);
            showSection(section);
            updateActiveNavLink(link);
        });
    });

    // Menu toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    if (menuToggle) {
        menuToggle.addEventListener('click', toggleMobileMenu);
    }

    // SOS buttons
    document.getElementById('sosBtn').addEventListener('click', activateSOS);
    document.getElementById('mainSosBtn').addEventListener('click', activateSOS);

    // Issue form
    document.getElementById('issueForm').addEventListener('submit', handleIssueSubmit);

    // Location button
    document.getElementById('getLocationBtn').addEventListener('click', getCurrentLocation);

    // Photo upload
    document.getElementById('photoUpload').addEventListener('change', handlePhotoUpload);

    // Voice recording
    document.getElementById('voiceRecordBtn').addEventListener('click', toggleVoiceRecorder);
    document.getElementById('startRecording').addEventListener('click', startRecording);
    document.getElementById('stopRecording').addEventListener('click', stopRecording);

    // Route calculation
    document.getElementById('calculateRoute').addEventListener('click', calculateSafeRoute);

    // Emergency contacts
    document.getElementById('addContactBtn').addEventListener('click', () => showModal('contactModal'));
    document.getElementById('contactForm').addEventListener('submit', handleContactSubmit);

    // SOS modal actions
    document.getElementById('callEmergency').addEventListener('click', callEmergencyServices);
    document.getElementById('cancelSos').addEventListener('click', () => closeModal('sosModal'));

    // Click outside modal to close
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.classList.add('hidden');
        }
    });
}

// Navigation functions
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Show target section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === `#${sectionId}`) {
            link.classList.add('active');
        }
    });
}

function updateActiveNavLink(activeLink) {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    activeLink.classList.add('active');
}

function toggleMobileMenu() {
    const nav = document.querySelector('.nav');
    nav.classList.toggle('mobile-open');
}

// Geolocation functions
function getCurrentLocation() {
    if (!navigator.geolocation) {
        showNotification('Geolocation is not supported by this browser.', 'error');
        return;
    }

    const locationBtn = document.getElementById('getLocationBtn');
    locationBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Getting Location...';

    navigator.geolocation.getCurrentPosition(
        (position) => {
            currentLocation = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude
            };

            // Update location input
            const locationInput = document.getElementById('locationInput');
            locationInput.value = `${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}`;

            // Update map placeholder
            updateMapDisplay();

            locationBtn.innerHTML = '<i class="fas fa-check"></i> Location Found';
            showNotification('Location successfully retrieved!', 'success');

            // Reset button after 2 seconds
            setTimeout(() => {
                locationBtn.innerHTML = '<i class="fas fa-map-marker-alt"></i> Get Current Location';
            }, 2000);
        },
        (error) => {
            console.error('Geolocation error:', error);
            locationBtn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Location Error';
            
            let errorMessage = 'Unable to get your location. ';
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Please allow location access.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information unavailable.';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Location request timed out.';
                    break;
                default:
                    errorMessage += 'Unknown error occurred.';
                    break;
            }
            
            showNotification(errorMessage, 'error');

            // Reset button after 3 seconds
            setTimeout(() => {
                locationBtn.innerHTML = '<i class="fas fa-map-marker-alt"></i> Get Current Location';
            }, 3000);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        }
    );
}

function updateMapDisplay() {
    const mapContainer = document.getElementById('map');
    if (currentLocation && mapContainer) {
        mapContainer.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <i class="fas fa-map-marker-alt" style="font-size: 2rem; color: var(--primary-color); margin-bottom: 10px;"></i>
                <p>Location: ${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}</p>
                <small style="color: var(--text-secondary);">Interactive map would load here in production</small>
            </div>
        `;
    }
}

// Issue reporting functions
function handleIssueSubmit(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const issueData = {
        id: Date.now(),
        type: document.getElementById('issueType').value,
        description: document.getElementById('description').value,
        priority: document.getElementById('priority').value,
        location: currentLocation || { latitude: 0, longitude: 0 },
        locationText: document.getElementById('locationInput').value,
        timestamp: new Date().toISOString(),
        status: 'pending',
        photos: Array.from(document.querySelectorAll('#mediaPreview img')).map(img => img.src),
        voiceNote: null // Would store voice recording in production
    };

    // Save to local storage
    userReports.push(issueData);
    localStorage.setItem('userReports', JSON.stringify(userReports));

    // Show success message
    showNotification('Issue reported successfully! Authorities have been notified.', 'success');

    // Reset form
    e.target.reset();
    document.getElementById('mediaPreview').innerHTML = '';
    document.getElementById('locationInput').value = '';
    document.getElementById('map').innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Click "Get Current Location" to show map</p>';

    // Update dashboard stats
    updateDashboardStats();

    // Simulate AI processing
    setTimeout(() => {
        showNotification('AI analysis complete: Issue categorized and assigned to relevant department.', 'info');
    }, 3000);
}

function handlePhotoUpload(e) {
    const files = Array.from(e.target.files);
    const preview = document.getElementById('mediaPreview');

    files.forEach(file => {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.style.maxWidth = '100px';
                img.style.maxHeight = '100px';
                img.style.objectFit = 'cover';
                img.style.borderRadius = '0.5rem';
                img.style.border = '1px solid var(--border)';
                preview.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
    });
}

// Voice recording functions
function toggleVoiceRecorder() {
    const recorder = document.getElementById('voiceRecorder');
    recorder.classList.toggle('hidden');
}

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        recordedChunks = [];

        mediaRecorder.addEventListener('dataavailable', (e) => {
            if (e.data.size > 0) {
                recordedChunks.push(e.data);
            }
        });

        mediaRecorder.addEventListener('stop', () => {
            const blob = new Blob(recordedChunks, { type: 'audio/webm' });
            const audioURL = URL.createObjectURL(blob);
            
            const audioPlayback = document.getElementById('audioPlayback');
            audioPlayback.src = audioURL;
            audioPlayback.classList.remove('hidden');
            
            // Stop all tracks
            stream.getTracks().forEach(track => track.stop());
        });

        mediaRecorder.start();
        
        // Update UI
        document.getElementById('startRecording').classList.add('hidden');
        document.getElementById('stopRecording').classList.remove('hidden');
        
        // Start timer
        recordingSeconds = 0;
        recordingTimer = setInterval(() => {
            recordingSeconds++;
            const minutes = Math.floor(recordingSeconds / 60);
            const seconds = recordingSeconds % 60;
            document.getElementById('recordingTimer').textContent = 
                `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }, 1000);

        showNotification('Recording started...', 'info');
    } catch (error) {
        console.error('Error starting recording:', error);
        showNotification('Could not access microphone. Please check permissions.', 'error');
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        
        // Update UI
        document.getElementById('startRecording').classList.remove('hidden');
        document.getElementById('stopRecording').classList.add('hidden');
        
        // Stop timer
        clearInterval(recordingTimer);
        
        showNotification('Recording saved!', 'success');
    }
}

// Safety features
function activateSOS() {
    showModal('sosModal');
    
    // Simulate emergency services notification
    setTimeout(() => {
        showNotification('Emergency services have been contacted!', 'success');
    }, 1000);

    // Simulate location sharing
    if (currentLocation) {
        setTimeout(() => {
            showNotification('Your location has been shared with emergency contacts.', 'info');
        }, 2000);
    } else {
        // Try to get location for emergency
        getCurrentLocation();
    }

    // Auto-dial simulation (in a real app, this would interface with phone dialer)
    setTimeout(() => {
        console.log('Auto-dialing emergency services...');
    }, 3000);
}

function callEmergencyServices() {
    // In a real application, this would initiate a phone call
    showNotification('Calling emergency services...', 'info');
    
    // Simulate call
    setTimeout(() => {
        showNotification('Connected to emergency services.', 'success');
    }, 2000);
}

function calculateSafeRoute() {
    const fromInput = document.getElementById('routeFrom');
    const toInput = document.getElementById('routeTo');
    const routeMap = document.getElementById('routeMap');

    if (!toInput.value.trim()) {
        showNotification('Please enter a destination.', 'error');
        return;
    }

    // Set default "from" location
    if (!fromInput.value.trim()) {
        fromInput.value = currentLocation ? 
            `${currentLocation.latitude.toFixed(6)}, ${currentLocation.longitude.toFixed(6)}` : 
            'Current Location';
    }

    // Simulate route calculation
    routeMap.innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <i class="fas fa-route" style="font-size: 3rem; color: var(--success-color); margin-bottom: 15px;"></i>
            <h4>Safe Route Calculated</h4>
            <p style="color: var(--text-secondary); margin: 10px 0;">
                From: ${fromInput.value}<br>
                To: ${toInput.value}
            </p>
            <div style="background: var(--surface); padding: 15px; border-radius: 0.5rem; margin-top: 15px;">
                <p><strong>Route Features:</strong></p>
                <ul style="text-align: left; display: inline-block;">
                    <li>Well-lit pathways prioritized</li>
                    <li>Busy areas selected for safety</li>
                    <li>High-crime zones avoided</li>
                    <li>Emergency services nearby</li>
                </ul>
            </div>
            <small style="color: var(--text-secondary);">Interactive map would show detailed route</small>
        </div>
    `;

    showNotification('Safe route calculated with AI-powered safety analysis!', 'success');
}

// Emergency contacts management
function handleContactSubmit(e) {
    e.preventDefault();

    const contactData = {
        id: Date.now(),
        name: document.getElementById('contactName').value,
        phone: document.getElementById('contactPhone').value,
        relation: document.getElementById('contactRelation').value
    };

    emergencyContacts.push(contactData);
    localStorage.setItem('emergencyContacts', JSON.stringify(emergencyContacts));

    loadEmergencyContacts();
    closeModal('contactModal');
    e.target.reset();
    
    showNotification('Emergency contact added successfully!', 'success');
}

function loadEmergencyContacts() {
    const contactsList = document.getElementById('contactsList');
    
    if (emergencyContacts.length === 0) {
        contactsList.innerHTML = '<p style="color: var(--text-secondary); text-align: center;">No emergency contacts added yet.</p>';
        return;
    }

    contactsList.innerHTML = emergencyContacts.map(contact => `
        <div class="contact-item">
            <div class="contact-info">
                <h4>${contact.name}</h4>
                <p>${contact.phone} • ${contact.relation}</p>
            </div>
            <button class="btn btn-small btn-secondary" onclick="removeContact(${contact.id})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

function removeContact(contactId) {
    emergencyContacts = emergencyContacts.filter(contact => contact.id !== contactId);
    localStorage.setItem('emergencyContacts', JSON.stringify(emergencyContacts));
    loadEmergencyContacts();
    showNotification('Contact removed.', 'info');
}

// Dashboard functions
function showDashboardTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    // Show/hide dashboard content
    document.querySelectorAll('.dashboard-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}Dashboard`).classList.add('active');
}

function updateDashboardStats() {
    // Update citizen dashboard stats
    const resolvedReports = userReports.filter(report => report.status === 'resolved');
    const pendingReports = userReports.filter(report => report.status === 'pending');

    document.getElementById('userReportsCount').textContent = userReports.length;
    document.getElementById('resolvedCount').textContent = resolvedReports.length;
    document.getElementById('pendingCount').textContent = pendingReports.length;

    // Update nearby issues (simulated)
    updateNearbyIssues();
}

function updateNearbyIssues() {
    const nearbyIssues = document.getElementById('nearbyIssues');
    
    const sampleIssues = [
        { type: 'Pothole', location: 'Main St & 1st Ave', priority: 'high', time: '2 hours ago' },
        { type: 'Street Light', location: 'Park Avenue', priority: 'medium', time: '1 day ago' },
        { type: 'Traffic Signal', location: 'Downtown Square', priority: 'critical', time: '3 hours ago' }
    ];

    nearbyIssues.innerHTML = sampleIssues.map(issue => `
        <div class="issue-item">
            <div class="issue-info">
                <h4>${issue.type} Issue</h4>
                <p>${issue.location} • ${issue.time}</p>
            </div>
            <span class="priority-${issue.priority}" style="font-weight: 600; text-transform: capitalize;">
                ${issue.priority}
            </span>
        </div>
    `).join('');
}

// Modal functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.remove('hidden');
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    modal.classList.add('hidden');
}

// Utility functions
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
    `;

    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: var(--background);
        border: 1px solid var(--border);
        border-radius: 0.5rem;
        padding: 1rem;
        box-shadow: var(--shadow-lg);
        z-index: 1002;
        max-width: 400px;
        animation: slideIn 0.3s ease;
    `;

    // Add type-specific styling
    const colors = {
        success: 'var(--success-color)',
        error: 'var(--error-color)',
        warning: 'var(--warning-color)',
        info: 'var(--primary-color)'
    };

    notification.style.borderLeftColor = colors[type];
    notification.style.borderLeftWidth = '4px';

    // Add to page
    document.body.appendChild(notification);

    // Remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-triangle',
        warning: 'exclamation-circle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

function initializeSampleData() {
    // Add some sample reports if none exist
    if (userReports.length === 0) {
        const sampleReports = [
            {
                id: 1,
                type: 'road',
                description: 'Large pothole causing vehicle damage',
                priority: 'high',
                location: { latitude: 40.7589, longitude: -73.9851 },
                locationText: 'Times Square, New York',
                timestamp: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
                status: 'pending'
            },
            {
                id: 2,
                type: 'lighting',
                description: 'Street light not working',
                priority: 'medium',
                location: { latitude: 40.7505, longitude: -73.9934 },
                locationText: 'Penn Station Area',
                timestamp: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
                status: 'resolved'
            }
        ];

        userReports = sampleReports;
        localStorage.setItem('userReports', JSON.stringify(userReports));
    }

    // Add sample emergency contact if none exist
    if (emergencyContacts.length === 0) {
        const sampleContact = {
            id: 1,
            name: 'Emergency Contact',
            phone: '+1 (555) 123-4567',
            relation: 'family'
        };
        
        emergencyContacts = [sampleContact];
        localStorage.setItem('emergencyContacts', JSON.stringify(emergencyContacts));
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }

    .notification-content {
        display: flex;
        align-items: center;
        gap: 0.75rem;
    }

    .notification-content i {
        font-size: 1.25rem;
    }

    .nav.mobile-open {
        display: flex;
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: var(--background);
        flex-direction: column;
        padding: 1rem;
        box-shadow: var(--shadow-lg);
        border-top: 1px solid var(--border);
    }

    @media (max-width: 768px) {
        .nav {
            display: none;
        }
    }
`;
document.head.appendChild(style);