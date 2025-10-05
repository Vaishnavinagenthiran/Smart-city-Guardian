#!/bin/bash

# Smart City Platform Deployment Script
# This script automates the complete setup and deployment process

set -e  # Exit on any error

echo "🏙️  Smart City Platform - Automated Deployment"
echo "================================================"

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}$1${NC}"
}

# Check if Node.js is installed
check_nodejs() {
    print_header "Checking Node.js installation..."
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version)
        print_status "Node.js is installed: $NODE_VERSION"

        # Check if version is adequate (v14+)
        NODE_MAJOR=$(echo $NODE_VERSION | cut -d. -f1 | sed 's/v//')
        if [ "$NODE_MAJOR" -ge 14 ]; then
            print_status "Node.js version is adequate"
        else
            print_error "Node.js version must be 14 or higher"
            exit 1
        fi
    else
        print_error "Node.js is not installed!"
        echo "Please install Node.js from: https://nodejs.org/"
        echo "Or use a package manager:"
        echo "  macOS: brew install node"
        echo "  Ubuntu: sudo apt install nodejs npm"
        echo "  Windows: Download from nodejs.org"
        exit 1
    fi
}

# Check if npm is available
check_npm() {
    print_header "Checking npm installation..."
    if command -v npm &> /dev/null; then
        NPM_VERSION=$(npm --version)
        print_status "npm is installed: $NPM_VERSION"
    else
        print_error "npm is not available!"
        exit 1
    fi
}

# Install dependencies
install_dependencies() {
    print_header "Installing Node.js dependencies..."

    if [ -f "package.json" ]; then
        print_status "Installing packages from package.json..."
        npm install
        print_status "Dependencies installed successfully!"
    else
        print_error "package.json not found!"
        exit 1
    fi
}

# Check required files
check_files() {
    print_header "Checking required files..."

    REQUIRED_FILES=("server.js" "index.html" "styles.css" "script.js" "realtime-script.js")

    for file in "${REQUIRED_FILES[@]}"; do
        if [ -f "$file" ]; then
            print_status "✓ $file found"
        else
            print_error "✗ $file is missing!"
            exit 1
        fi
    done
}

# Start the application
start_application() {
    print_header "Starting Smart City Platform..."

    # Kill any existing processes on port 3001
    print_status "Checking for existing processes on port 3001..."
    if lsof -t -i:3001 > /dev/null 2>&1; then
        print_warning "Port 3001 is in use. Attempting to free it..."
        pkill -f "node server.js" || true
        sleep 2
    fi

    # Start the server
    print_status "Starting real-time server on port 3001..."
    node server.js &
    SERVER_PID=$!

    # Wait a moment for server to start
    sleep 3

    # Check if server is running
    if kill -0 $SERVER_PID 2>/dev/null; then
        print_status "✓ Server started successfully (PID: $SERVER_PID)"

        # Open the application in default browser
        print_status "Opening Smart City Platform in your browser..."

        if command -v xdg-open &> /dev/null; then
            # Linux
            xdg-open "file://$(pwd)/index.html" &
        elif command -v open &> /dev/null; then
            # macOS
            open "file://$(pwd)/index.html" &
        elif command -v start &> /dev/null; then
            # Windows (Git Bash)
            start "file://$(pwd)/index.html" &
        else
            print_warning "Could not auto-open browser. Please open index.html manually."
        fi

        echo ""
        print_header "🚀 Smart City Platform is now running!"
        echo ""
        echo "📱 Application URL: file://$(pwd)/index.html"
        echo "🔌 WebSocket Server: ws://localhost:3001/ws"
        echo "🌐 API Endpoint: http://localhost:3001/api"
        echo "📡 SSE Fallback: http://localhost:3001/api/events"
        echo ""
        print_status "Press Ctrl+C to stop the server"
        echo ""

        # Wait for the server process
        wait $SERVER_PID

    else
        print_error "Failed to start server!"
        exit 1
    fi
}

# Alternative: Start with HTTP server for better compatibility
start_with_http_server() {
    print_header "Starting with HTTP server for better compatibility..."

    # Start the WebSocket server
    print_status "Starting WebSocket server..."
    node server.js &
    SERVER_PID=$!
    sleep 2

    # Start HTTP server for static files
    print_status "Starting HTTP server on port 8080..."

    if command -v python3 &> /dev/null; then
        python3 -m http.server 8080 &
        HTTP_PID=$!
    elif command -v python &> /dev/null; then
        python -m SimpleHTTPServer 8080 &
        HTTP_PID=$!
    elif command -v npx &> /dev/null; then
        npx http-server -p 8080 --cors &
        HTTP_PID=$!
    else
        print_warning "No HTTP server available. Using file:// protocol."
        start_application
        return
    fi

    sleep 2

    print_status "✓ Both servers started successfully"
    echo ""
    print_header "🚀 Smart City Platform is now running!"
    echo ""
    echo "📱 Application URL: http://localhost:8080/index.html"
    echo "🔌 WebSocket Server: ws://localhost:3001/ws"
    echo "🌐 API Endpoint: http://localhost:3001/api"
    echo ""

    # Open browser
    if command -v xdg-open &> /dev/null; then
        xdg-open "http://localhost:8080/index.html" &
    elif command -v open &> /dev/null; then
        open "http://localhost:8080/index.html" &
    fi

    print_status "Press Ctrl+C to stop both servers"

    # Function to cleanup both processes
    cleanup() {
        print_status "Shutting down servers..."
        kill $SERVER_PID 2>/dev/null || true
        kill $HTTP_PID 2>/dev/null || true
        exit 0
    }

    trap cleanup SIGINT SIGTERM

    # Wait for processes
    wait
}

# Show usage information
show_usage() {
    echo "Usage: $0 [options]"
    echo ""
    echo "Options:"
    echo "  --http     Start with HTTP server (recommended for production)"
    echo "  --dev      Start in development mode with auto-restart"
    echo "  --help     Show this help message"
    echo ""
    echo "Examples:"
    echo "  $0                 # Start with file:// protocol"
    echo "  $0 --http          # Start with HTTP server"
    echo "  $0 --dev           # Start in development mode"
}

# Development mode with nodemon
start_dev_mode() {
    print_header "Starting in development mode..."

    # Check if nodemon is available
    if ! command -v nodemon &> /dev/null; then
        print_status "Installing nodemon for development..."
        npm install -g nodemon
    fi

    print_status "Starting with nodemon (auto-restart on file changes)..."
    nodemon server.js
}

# Main execution
main() {
    print_header "Smart City Platform Setup"
    echo ""

    # Parse command line arguments
    case "${1:-}" in
        --help)
            show_usage
            exit 0
            ;;
        --http)
            HTTP_MODE=true
            ;;
        --dev)
            DEV_MODE=true
            ;;
    esac

    # Run checks
    check_nodejs
    check_npm
    check_files
    install_dependencies

    echo ""

    # Start based on mode
    if [ "${DEV_MODE:-}" = true ]; then
        start_dev_mode
    elif [ "${HTTP_MODE:-}" = true ]; then
        start_with_http_server
    else
        start_application
    fi
}

# Run main function with all arguments
main "$@"
