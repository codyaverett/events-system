# Event Dashboard - System Monitoring Platform

A comprehensive real-time system monitoring platform with event tracking, service health monitoring, alerts, and metrics visualization.

## Features

- 🎯 **Real-time Event Monitoring** - Track system events with WebSocket live updates
- 🏥 **Service Health Tracking** - Monitor service status and health metrics
- 🚨 **Alert Management** - Create, track, and resolve alerts
- 📊 **Metrics & Visualization** - Charts and dashboards for system metrics
- 🔧 **CLI Tool** - Command-line interface for event and service management
- 🐳 **Fully Containerized** - Docker/Podman ready with orchestration
- 🔌 **WebSocket Support** - Real-time updates across all components

## Quick Start

### Prerequisites

- Docker and Docker Compose (or Podman)
- Make
- Node.js 18+ (for local development)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/event-dash.git
cd event-dash
```

2. Build and start all services:
```bash
make build
make up
```

3. Access the dashboard:
- Dashboard: http://localhost:3000
- API: http://localhost:5001
- Database: localhost:5432

### Using the Makefile

The project includes a self-documented Makefile. Run `make help` to see all available commands:

```bash
make help          # Show all available commands
make build         # Build all containers
make up            # Start all services
make down          # Stop all services
make dev           # Start in development mode
make logs          # View logs
make test          # Run all tests
make clean         # Clean up resources
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Vue Dashboard                        │
│                 (Real-time monitoring UI)                │
└────────────────────┬───────────────────┬────────────────┘
                     │                   │
                WebSocket            HTTP/REST
                     │                   │
┌────────────────────▼───────────────────▼────────────────┐
│                    Express API                           │
│              (REST + WebSocket Server)                   │
└────────────────────┬─────────────────────────────────────┘
                     │
                     ▼
         ┌──────────────────────┐
         │    PostgreSQL DB      │
         │  (Events, Services,   │
         │   Alerts, Metrics)    │
         └──────────────────────┘
                     ▲
                     │
         ┌──────────────────────┐
         │      CLI Tool         │
         │  (Event Management)   │
         └──────────────────────┘
```

## Components

### API Service
- RESTful endpoints for CRUD operations
- WebSocket server for real-time updates
- Event-driven architecture
- PostgreSQL database integration
- Rate limiting and security middleware

### Dashboard
- Vue 3 with Composition API
- Real-time WebSocket updates
- Interactive charts and visualizations
- Service health monitoring
- Alert management interface
- Responsive design with Tailwind CSS

### CLI Tool
- Interactive and command modes
- Event creation and management
- Service health checks
- Alert management
- Metrics recording
- Real-time event watching

### Database
- PostgreSQL with optimized schema
- Event storage with tagging
- Service registry
- Alert tracking
- Metrics time-series data
- Automatic migrations

## Development

### Local Development Setup

1. Install dependencies:
```bash
make install
```

2. Start development environment:
```bash
make dev
```

3. Run specific service:
```bash
# Terminal 1 - Database
docker-compose up postgres

# Terminal 2 - API
cd api && npm run dev

# Terminal 3 - Dashboard
cd dashboard && npm run dev
```

### Testing

Run all tests:
```bash
make test
```

Run specific tests:
```bash
make test-api        # API tests
make test-dashboard  # Dashboard tests
make test-cli        # CLI tests
```

### Code Quality

```bash
make lint    # Run linters
make format  # Format code
```

## CLI Usage

The CLI tool provides comprehensive event and service management:

### Events
```bash
# List events
docker-compose run cli events list --limit 20

# Create event
docker-compose run cli events create

# Watch events in real-time
docker-compose run cli events watch --level error

# Tag event
docker-compose run cli events tag <event-id>
```

### Services
```bash
# List services
docker-compose run cli services list

# Check service health
docker-compose run cli services health

# Update service status
docker-compose run cli services status <service-id> healthy
```

### Alerts
```bash
# List active alerts
docker-compose run cli alerts list --active

# Resolve alert
docker-compose run cli alerts resolve <alert-id>

# View alert statistics
docker-compose run cli alerts stats
```

## API Documentation

See [API Documentation](docs/api.md) for detailed endpoint information.

## Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
# API Configuration
NODE_ENV=production
PORT=5000
DB_HOST=postgres
DB_PORT=5432
DB_NAME=eventdash
DB_USER=eventdash
DB_PASSWORD=eventdash123
JWT_SECRET=your-secret-key
CORS_ORIGIN=http://localhost:3000

# Dashboard Configuration
VITE_API_URL=http://localhost:5000
VITE_WS_URL=ws://localhost:5000

# CLI Configuration
API_URL=http://localhost:5000/api
```

## Database Schema

The system uses PostgreSQL with the following main tables:
- `events` - System events with tagging support
- `services` - Service registry and status
- `alerts` - Alert tracking and resolution
- `service_metrics` - Time-series metrics data
- `tags` - Event categorization

See [Database Documentation](docs/database.md) for schema details.

## Deployment

### Production Deployment

1. Update environment variables for production
2. Build production images:
```bash
make build-no-cache
```

3. Deploy with Docker Compose:
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Using Podman

The system is Podman-compatible:
```bash
make podman-up    # Start with Podman
make podman-down  # Stop Podman services
```

## Monitoring

### Health Checks

All services include health check endpoints:
- API: `GET /health`
- Dashboard: Nginx health check
- Database: PostgreSQL health check

### Metrics

The system tracks:
- CPU usage
- Memory usage
- Disk usage
- Request counts
- Error rates
- Response times

## Backup & Restore

### Database Backup
```bash
make backup  # Creates timestamped backup
```

### Database Restore
```bash
make restore  # Restores from latest backup
```

## Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 3000, 5000, and 5432 are available
2. **Database connection**: Check PostgreSQL is running and credentials are correct
3. **WebSocket connection**: Ensure firewall allows WebSocket connections
4. **Docker resources**: Allocate sufficient memory and CPU to Docker

### Logs

View logs for debugging:
```bash
make logs           # All services
make logs-api       # API only
make logs-dashboard # Dashboard only
make logs-db        # Database only
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions, please create an issue in the GitHub repository.