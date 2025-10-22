# API Documentation

## Base URL

```
http://localhost:5000/api
```

## Authentication

Currently, the API does not require authentication. In production, implement JWT authentication.

## WebSocket Connection

Connect to WebSocket server at:
```
ws://localhost:5000
```

### WebSocket Events

#### Client → Server Events

| Event | Description | Data |
|-------|-------------|------|
| `subscribe` | Subscribe to a room | `room: string` |
| `unsubscribe` | Unsubscribe from a room | `room: string` |

#### Server → Client Events

| Event | Description | Data |
|-------|-------------|------|
| `new_event` | New event created | Event object |
| `service_event` | Service-specific event | Event object |
| `service_status_changed` | Service status update | Service object |
| `alert_created` | New alert | Alert object |
| `alert_resolved` | Alert resolved | Alert object |
| `metrics_updated` | Metrics update | Metrics object |

## REST Endpoints

### Events

#### List Events
```http
GET /api/events
```

**Query Parameters:**
- `service` (string) - Filter by service name
- `level` (string) - Filter by level (debug|info|warning|error|critical)
- `tag` (string) - Filter by tag
- `from` (datetime) - Start date filter
- `to` (datetime) - End date filter
- `limit` (integer) - Limit results (default: 100)
- `offset` (integer) - Offset for pagination
- `sort` (string) - Sort field (created_at|level|service_name)
- `order` (string) - Sort order (ASC|DESC)

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "service_name": "api-gateway",
      "event_type": "error",
      "level": "error",
      "title": "Connection timeout",
      "message": "Failed to connect to database",
      "metadata": {},
      "tags": ["production", "database"],
      "source": "api-server-1",
      "correlation_id": "req-123",
      "created_at": "2024-01-01T12:00:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 100,
    "offset": 0,
    "pages": 2
  }
}
```

#### Get Event by ID
```http
GET /api/events/:id
```

**Response:**
```json
{
  "id": "uuid",
  "service_name": "api-gateway",
  "event_type": "error",
  "level": "error",
  "title": "Connection timeout",
  "message": "Failed to connect to database",
  "metadata": {},
  "tags": ["production", "database"],
  "source": "api-server-1",
  "correlation_id": "req-123",
  "created_at": "2024-01-01T12:00:00Z",
  "updated_at": "2024-01-01T12:00:00Z"
}
```

#### Create Event
```http
POST /api/events
```

**Request Body:**
```json
{
  "service_name": "api-gateway",
  "event_type": "error",
  "level": "error",
  "title": "Connection timeout",
  "message": "Failed to connect to database",
  "metadata": {
    "error_code": "DB_CONN_TIMEOUT",
    "retry_count": 3
  },
  "tags": ["production", "database"],
  "source": "api-server-1",
  "correlation_id": "req-123"
}
```

**Response:** 201 Created
```json
{
  "id": "new-uuid",
  "service_name": "api-gateway",
  ...
}
```

#### Update Event Tags
```http
PATCH /api/events/:id/tags
```

**Request Body:**
```json
{
  "tags": ["production", "database", "critical"]
}
```

#### Delete Event
```http
DELETE /api/events/:id
```

**Response:** 200 OK
```json
{
  "message": "Event deleted successfully",
  "id": "uuid"
}
```

#### Get Event Statistics
```http
GET /api/events/stats/summary
```

**Query Parameters:**
- `period` (string) - Time period (1h|24h|7d|30d)

**Response:**
```json
{
  "total_events": 1234,
  "unique_services": 15,
  "error_count": 45,
  "warning_count": 123,
  "info_count": 987,
  "breakdown": {
    "by_level": {},
    "by_service": {}
  }
}
```

### Services

#### List Services
```http
GET /api/services
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "api-gateway",
    "display_name": "API Gateway",
    "description": "Main API gateway service",
    "status": "healthy",
    "health_check_url": "http://api-gateway/health",
    "last_seen": "2024-01-01T12:00:00Z",
    "metadata": {},
    "tags": ["production", "api"],
    "events_last_hour": 23,
    "active_alerts": 0,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T12:00:00Z"
  }
]
```

#### Get Service
```http
GET /api/services/:identifier
```
Note: identifier can be either ID or service name

#### Create Service
```http
POST /api/services
```

**Request Body:**
```json
{
  "name": "new-service",
  "display_name": "New Service",
  "description": "Description of the service",
  "health_check_url": "http://new-service/health",
  "metadata": {},
  "tags": ["production"]
}
```

#### Update Service
```http
PUT /api/services/:id
```

**Request Body:**
```json
{
  "display_name": "Updated Name",
  "description": "Updated description",
  "health_check_url": "http://service/health",
  "metadata": {},
  "tags": ["production", "updated"]
}
```

#### Update Service Status
```http
PATCH /api/services/:id/status
```

**Request Body:**
```json
{
  "status": "healthy"
}
```

Valid statuses: `healthy`, `degraded`, `down`, `unknown`

#### Delete Service
```http
DELETE /api/services/:id
```

#### Get Service Health Overview
```http
GET /api/services/health/overview
```

**Response:**
```json
{
  "total_services": 10,
  "healthy": 8,
  "degraded": 1,
  "down": 1,
  "unknown": 0,
  "recently_active": 9
}
```

### Alerts

#### List Alerts
```http
GET /api/alerts
```

**Query Parameters:**
- `service_id` (string) - Filter by service ID
- `is_active` (boolean) - Filter by active status
- `severity` (string) - Filter by severity
- `limit` (integer) - Limit results (default: 100)
- `offset` (integer) - Offset for pagination

#### Get Alert
```http
GET /api/alerts/:id
```

#### Create Alert
```http
POST /api/alerts
```

**Request Body:**
```json
{
  "service_id": "uuid",
  "alert_type": "cpu_high",
  "severity": "error",
  "title": "High CPU Usage",
  "description": "CPU usage exceeded 80%",
  "threshold_value": 80,
  "current_value": 85.5
}
```

#### Resolve Alert
```http
PATCH /api/alerts/:id/resolve
```

**Request Body:**
```json
{
  "resolution_notes": "Scaled up instances"
}
```

#### Delete Alert
```http
DELETE /api/alerts/:id
```

#### Get Alert Statistics
```http
GET /api/alerts/stats/summary
```

**Response:**
```json
{
  "total_alerts": 150,
  "active_alerts": 12,
  "resolved_alerts": 138,
  "active_critical": 2,
  "active_error": 5,
  "active_warning": 5,
  "avg_resolution_time_seconds": 1800
}
```

### Metrics

#### List Service Metrics
```http
GET /api/metrics/service/:serviceId
```

**Query Parameters:**
- `from` (datetime) - Start date
- `to` (datetime) - End date
- `limit` (integer) - Limit results
- `interval` (string) - Time interval (5m|15m|1h|1d)

#### Record Metrics
```http
POST /api/metrics/service/:serviceId
```

**Request Body:**
```json
{
  "cpu_usage": 45.2,
  "memory_usage": 62.8,
  "disk_usage": 30.5,
  "request_count": 1523,
  "error_rate": 0.5,
  "response_time_ms": 125,
  "custom_metrics": {
    "active_connections": 45,
    "queue_size": 12
  }
}
```

#### Get Latest Metrics
```http
GET /api/metrics/latest
```

**Response:** Array of latest metrics for all services

#### Get Aggregated Metrics
```http
GET /api/metrics/aggregate
```

**Query Parameters:**
- `interval` (string) - Time interval (1h|24h|7d|30d)
- `groupBy` (string) - Group by (service|time)

## Error Responses

All error responses follow this format:

```json
{
  "error": "Error type",
  "message": "Human-readable error message",
  "details": {}
}
```

### Common HTTP Status Codes

- `200 OK` - Request succeeded
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request parameters
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource already exists
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

## Rate Limiting

The API implements rate limiting:
- Default: 100 requests per 15 minutes per IP
- Strict endpoints: 10 requests per 15 minutes per IP

Rate limit information is included in response headers:
- `RateLimit-Limit`: Maximum requests allowed
- `RateLimit-Remaining`: Remaining requests
- `RateLimit-Reset`: Time when limit resets

## Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00Z",
  "uptime": 3600,
  "environment": "production"
}
```