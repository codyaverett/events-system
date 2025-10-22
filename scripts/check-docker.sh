#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔍 Checking Docker setup..."
echo "=========================="

# Check if Docker is installed
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker is installed: $(docker --version)"
else
    echo -e "${RED}✗${NC} Docker is not installed"
    echo "Please install Docker Desktop from: https://www.docker.com/products/docker-desktop"
    exit 1
fi

# Check if Docker daemon is running
if docker info &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker daemon is running"
else
    echo -e "${RED}✗${NC} Docker daemon is not running"
    echo ""
    echo "Please start Docker Desktop:"
    
    # Check the operating system
    if [[ "$OSTYPE" == "darwin"* ]]; then
        echo "  - Open Docker Desktop from Applications"
        echo "  - Or run: open -a Docker"
        echo ""
        echo "Would you like to try starting Docker Desktop now? (y/n)"
        read -r response
        if [[ "$response" == "y" ]]; then
            open -a Docker 2>/dev/null || echo "Could not start Docker Desktop automatically"
            echo "Waiting for Docker to start..."
            for i in {1..30}; do
                if docker info &> /dev/null; then
                    echo -e "${GREEN}✓${NC} Docker started successfully!"
                    break
                fi
                echo -n "."
                sleep 2
            done
        fi
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        echo "  - Run: sudo systemctl start docker"
        echo "  - Or: sudo service docker start"
    fi
    exit 1
fi

# Check Docker Compose
if command -v docker-compose &> /dev/null; then
    echo -e "${GREEN}✓${NC} Docker Compose is installed: $(docker-compose --version)"
elif docker compose version &> /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Docker Compose V2 is installed"
    echo -e "${YELLOW}Note:${NC} You might need to use 'docker compose' instead of 'docker-compose'"
else
    echo -e "${RED}✗${NC} Docker Compose is not installed"
    exit 1
fi

# Check available disk space
AVAILABLE_SPACE=$(df -h . | awk 'NR==2 {print $4}')
echo -e "${GREEN}✓${NC} Available disk space: $AVAILABLE_SPACE"

# Check if required ports are available
echo ""
echo "Checking required ports..."
for port in 3000 5000 5432; do
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${YELLOW}⚠${NC}  Port $port is already in use"
        echo "    Running process: $(lsof -Pi :$port -sTCP:LISTEN 2>/dev/null | grep LISTEN)"
    else
        echo -e "${GREEN}✓${NC} Port $port is available"
    fi
done

echo ""
echo "=========================="
echo -e "${GREEN}Docker check complete!${NC}"
echo ""
echo "If all checks passed, you can run:"
echo "  make build"
echo "  make up"