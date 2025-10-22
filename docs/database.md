# Database Documentation

## Overview

The Event Dashboard uses PostgreSQL as its primary data store. The database is designed for high-performance event tracking, service monitoring, and metrics storage.

## Database Schema

### Tables

#### events
Stores all system events with comprehensive metadata.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | UUID | Primary key | PK, DEFAULT uuid_generate_v4() |
| service_name | VARCHAR(100) | Service that generated the event | NOT NULL, INDEXED |
| event_type | VARCHAR(50) | Type of event | NOT NULL |
| level | event_level | Event severity level | NOT NULL, DEFAULT 'info', INDEXED |
| title | VARCHAR(255) | Event title | NOT NULL |
| message | TEXT | Detailed message | |
| metadata | JSONB | Additional metadata | INDEXED (GIN) |
| tags | TEXT[] | Array of tags | INDEXED (GIN) |
| source | VARCHAR(100) | Event source/origin | |
| correlation_id | VARCHAR(100) | Correlation ID for tracking | |
| created_at | TIMESTAMPTZ | Creation timestamp | DEFAULT CURRENT_TIMESTAMP, INDEXED |
| updated_at | TIMESTAMPTZ | Last update timestamp | DEFAULT CURRENT_TIMESTAMP |

#### services
Registry of all monitored services.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | UUID | Primary key | PK, DEFAULT uuid_generate_v4() |
| name | VARCHAR(100) | Unique service identifier | UNIQUE, NOT NULL |
| display_name | VARCHAR(255) | Human-readable name | |
| description | TEXT | Service description | |
| status | service_status | Current status | DEFAULT 'unknown' |
| health_check_url | VARCHAR(500) | Health check endpoint | |
| last_seen | TIMESTAMPTZ | Last activity timestamp | |
| metadata | JSONB | Additional metadata | |
| tags | TEXT[] | Array of tags | |
| created_at | TIMESTAMPTZ | Creation timestamp | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMPTZ | Last update timestamp | DEFAULT CURRENT_TIMESTAMP |

#### service_metrics
Time-series metrics data for services.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | UUID | Primary key | PK, DEFAULT uuid_generate_v4() |
| service_id | UUID | Foreign key to services | FK, INDEXED |
| cpu_usage | DECIMAL(5,2) | CPU usage percentage | |
| memory_usage | DECIMAL(5,2) | Memory usage percentage | |
| disk_usage | DECIMAL(5,2) | Disk usage percentage | |
| request_count | INTEGER | Number of requests | |
| error_rate | DECIMAL(5,2) | Error rate percentage | |
| response_time_ms | INTEGER | Average response time | |
| custom_metrics | JSONB | Custom metrics data | |
| recorded_at | TIMESTAMPTZ | Metric timestamp | DEFAULT CURRENT_TIMESTAMP, INDEXED |

#### alerts
Alert tracking and management.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | UUID | Primary key | PK, DEFAULT uuid_generate_v4() |
| service_id | UUID | Foreign key to services | FK, INDEXED |
| alert_type | VARCHAR(50) | Type of alert | NOT NULL |
| severity | event_level | Alert severity | NOT NULL |
| title | VARCHAR(255) | Alert title | NOT NULL |
| description | TEXT | Alert description | |
| threshold_value | DECIMAL | Threshold that triggered alert | |
| current_value | DECIMAL | Current value when triggered | |
| is_active | BOOLEAN | Active status | DEFAULT true, INDEXED |
| triggered_at | TIMESTAMPTZ | When alert was triggered | DEFAULT CURRENT_TIMESTAMP, INDEXED |
| resolved_at | TIMESTAMPTZ | When alert was resolved | |

#### tags
Centralized tag management.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | UUID | Primary key | PK, DEFAULT uuid_generate_v4() |
| name | VARCHAR(50) | Tag name | UNIQUE, NOT NULL |
| color | VARCHAR(7) | Hex color code | |
| description | TEXT | Tag description | |
| created_at | TIMESTAMPTZ | Creation timestamp | DEFAULT CURRENT_TIMESTAMP |

### Enum Types

#### event_level
```sql
CREATE TYPE event_level AS ENUM (
  'debug',
  'info',
  'warning',
  'error',
  'critical'
);
```

#### service_status
```sql
CREATE TYPE service_status AS ENUM (
  'healthy',
  'degraded',
  'down',
  'unknown'
);
```

### Views

#### event_statistics
Aggregated event statistics by hour, service, and level.

```sql
CREATE VIEW event_statistics AS
SELECT 
    DATE_TRUNC('hour', created_at) as hour,
    service_name,
    level,
    COUNT(*) as event_count
FROM events
GROUP BY hour, service_name, level
ORDER BY hour DESC;
```

#### service_health_overview
Comprehensive service health summary with latest metrics.

```sql
CREATE VIEW service_health_overview AS
SELECT 
    s.id,
    s.name,
    s.display_name,
    s.status,
    s.last_seen,
    COUNT(DISTINCT e.id) FILTER (WHERE e.created_at > NOW() - INTERVAL '1 hour') as events_last_hour,
    COUNT(DISTINCT a.id) FILTER (WHERE a.is_active = true) as active_alerts,
    sm.cpu_usage as latest_cpu_usage,
    sm.memory_usage as latest_memory_usage,
    sm.response_time_ms as latest_response_time
FROM services s
LEFT JOIN events e ON s.name = e.service_name
LEFT JOIN alerts a ON s.id = a.service_id
LEFT JOIN LATERAL (
    SELECT cpu_usage, memory_usage, response_time_ms
    FROM service_metrics
    WHERE service_id = s.id
    ORDER BY recorded_at DESC
    LIMIT 1
) sm ON true
GROUP BY s.id, s.name, s.display_name, s.status, s.last_seen, 
         sm.cpu_usage, sm.memory_usage, sm.response_time_ms;
```

### Indexes

#### Performance Indexes

Events table:
- `idx_events_service_name` - Quick service filtering
- `idx_events_created_at` - Time-based queries
- `idx_events_level` - Level-based filtering
- `idx_events_tags` - GIN index for tag searches
- `idx_events_metadata` - GIN index for JSONB queries

Service metrics table:
- `idx_service_metrics_service_id` - Service-specific queries
- `idx_service_metrics_recorded_at` - Time-series queries

Alerts table:
- `idx_alerts_service_id` - Service-specific alerts
- `idx_alerts_is_active` - Active alert filtering
- `idx_alerts_triggered_at` - Time-based queries

### Triggers

#### update_updated_at_column
Automatically updates the `updated_at` column on UPDATE operations.

```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';
```

Applied to:
- events table
- services table

## Query Patterns

### Common Queries

#### Get recent events for a service
```sql
SELECT * FROM events
WHERE service_name = 'api-gateway'
  AND created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC
LIMIT 100;
```

#### Get service health status
```sql
SELECT * FROM service_health_overview
WHERE status != 'healthy'
ORDER BY active_alerts DESC, events_last_hour DESC;
```

#### Get active alerts with service info
```sql
SELECT 
    a.*,
    s.name as service_name,
    s.display_name
FROM alerts a
JOIN services s ON a.service_id = s.id
WHERE a.is_active = true
ORDER BY a.severity, a.triggered_at DESC;
```

#### Get metrics trend for a service
```sql
SELECT 
    DATE_TRUNC('hour', recorded_at) as hour,
    AVG(cpu_usage) as avg_cpu,
    AVG(memory_usage) as avg_memory,
    AVG(response_time_ms) as avg_response_time
FROM service_metrics
WHERE service_id = :service_id
  AND recorded_at > NOW() - INTERVAL '24 hours'
GROUP BY hour
ORDER BY hour;
```

## Maintenance

### Backup Strategy

1. **Automated Backups**
   - Daily full backups
   - Hourly incremental backups
   - 30-day retention policy

2. **Backup Commands**
   ```bash
   # Create backup
   pg_dump -U eventdash eventdash > backup.sql
   
   # Restore backup
   psql -U eventdash eventdash < backup.sql
   ```

3. **Using Make commands**
   ```bash
   make backup   # Creates timestamped backup
   make restore  # Restores from latest backup
   ```

### Data Retention

#### Events Table
- Keep high-priority events (error, critical) for 90 days
- Keep normal events (info, debug) for 30 days
- Archive old events to cold storage

```sql
-- Example cleanup query
DELETE FROM events
WHERE created_at < NOW() - INTERVAL '30 days'
  AND level IN ('debug', 'info');
```

#### Metrics Table
- Keep detailed metrics for 7 days
- Keep hourly aggregates for 30 days
- Keep daily aggregates for 1 year

```sql
-- Aggregate old metrics before deletion
INSERT INTO metrics_daily_aggregate
SELECT 
    service_id,
    DATE_TRUNC('day', recorded_at) as day,
    AVG(cpu_usage) as avg_cpu,
    AVG(memory_usage) as avg_memory,
    -- ... other aggregations
FROM service_metrics
WHERE recorded_at < NOW() - INTERVAL '7 days'
GROUP BY service_id, day;

-- Delete detailed metrics
DELETE FROM service_metrics
WHERE recorded_at < NOW() - INTERVAL '7 days';
```

### Performance Optimization

1. **Vacuum regularly**
   ```sql
   VACUUM ANALYZE events;
   VACUUM ANALYZE service_metrics;
   ```

2. **Monitor index usage**
   ```sql
   SELECT 
       schemaname,
       tablename,
       indexname,
       idx_scan,
       idx_tup_read,
       idx_tup_fetch
   FROM pg_stat_user_indexes
   ORDER BY idx_scan DESC;
   ```

3. **Partition large tables**
   - Consider partitioning events table by created_at
   - Consider partitioning metrics table by recorded_at

## Migrations

### Running Migrations

```bash
# Via Make
make db-migrate

# Via API container
docker-compose exec api npm run migrate
```

### Creating New Migrations

1. Create migration file in `api/src/database/migrations/`
2. Name format: `YYYYMMDD_description.sql`
3. Include both UP and DOWN migrations

Example migration:
```sql
-- UP
ALTER TABLE services ADD COLUMN region VARCHAR(50);

-- DOWN
ALTER TABLE services DROP COLUMN region;
```

## Monitoring

### Key Metrics to Monitor

1. **Table sizes**
   ```sql
   SELECT 
       relname as table_name,
       pg_size_pretty(pg_total_relation_size(relid)) as total_size
   FROM pg_catalog.pg_statio_user_tables
   ORDER BY pg_total_relation_size(relid) DESC;
   ```

2. **Query performance**
   ```sql
   SELECT 
       query,
       calls,
       total_time,
       mean_time,
       max_time
   FROM pg_stat_statements
   ORDER BY total_time DESC
   LIMIT 10;
   ```

3. **Connection count**
   ```sql
   SELECT count(*) FROM pg_stat_activity;
   ```

## Security

### Access Control

1. **Separate users for different components**
   - Read-only user for dashboard
   - Read-write user for API
   - Admin user for migrations

2. **Example user creation**
   ```sql
   -- Read-only user
   CREATE USER dashboard_user WITH PASSWORD 'secure_password';
   GRANT CONNECT ON DATABASE eventdash TO dashboard_user;
   GRANT USAGE ON SCHEMA public TO dashboard_user;
   GRANT SELECT ON ALL TABLES IN SCHEMA public TO dashboard_user;
   
   -- Read-write user
   CREATE USER api_user WITH PASSWORD 'secure_password';
   GRANT CONNECT ON DATABASE eventdash TO api_user;
   GRANT USAGE ON SCHEMA public TO api_user;
   GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO api_user;
   ```

### Encryption

- Use SSL/TLS for connections
- Encrypt sensitive data in metadata fields
- Use environment variables for credentials
- Never store passwords or keys in the database