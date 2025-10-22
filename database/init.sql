-- Event Dashboard Database Schema
-- ================================

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE event_level AS ENUM ('debug', 'info', 'warning', 'error', 'critical');
CREATE TYPE service_status AS ENUM ('healthy', 'degraded', 'down', 'unknown');

-- Events table
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_name VARCHAR(100) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    level event_level NOT NULL DEFAULT 'info',
    title VARCHAR(255) NOT NULL,
    message TEXT,
    metadata JSONB,
    tags TEXT[],
    source VARCHAR(100),
    correlation_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Services table
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    display_name VARCHAR(255),
    description TEXT,
    status service_status DEFAULT 'unknown',
    health_check_url VARCHAR(500),
    last_seen TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Service metrics table
CREATE TABLE service_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    cpu_usage DECIMAL(5,2),
    memory_usage DECIMAL(5,2),
    disk_usage DECIMAL(5,2),
    request_count INTEGER,
    error_rate DECIMAL(5,2),
    response_time_ms INTEGER,
    custom_metrics JSONB,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Tags table for better tag management
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) UNIQUE NOT NULL,
    color VARCHAR(7),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Alerts table
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL,
    severity event_level NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    threshold_value DECIMAL,
    current_value DECIMAL,
    is_active BOOLEAN DEFAULT true,
    triggered_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP WITH TIME ZONE
);

-- Create indexes for better query performance
CREATE INDEX idx_events_service_name ON events(service_name);
CREATE INDEX idx_events_created_at ON events(created_at DESC);
CREATE INDEX idx_events_level ON events(level);
CREATE INDEX idx_events_tags ON events USING GIN(tags);
CREATE INDEX idx_events_metadata ON events USING GIN(metadata);

CREATE INDEX idx_service_metrics_service_id ON service_metrics(service_id);
CREATE INDEX idx_service_metrics_recorded_at ON service_metrics(recorded_at DESC);

CREATE INDEX idx_alerts_service_id ON alerts(service_id);
CREATE INDEX idx_alerts_is_active ON alerts(is_active);
CREATE INDEX idx_alerts_triggered_at ON alerts(triggered_at DESC);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some default tags
INSERT INTO tags (name, color, description) VALUES
    ('production', '#ff0000', 'Production environment'),
    ('staging', '#ff9800', 'Staging environment'),
    ('development', '#4caf50', 'Development environment'),
    ('database', '#2196f3', 'Database related'),
    ('api', '#9c27b0', 'API related'),
    ('frontend', '#00bcd4', 'Frontend related'),
    ('performance', '#ffeb3b', 'Performance related'),
    ('security', '#f44336', 'Security related'),
    ('bug', '#ff5722', 'Bug reports'),
    ('feature', '#8bc34a', 'New features');

-- Insert sample services
INSERT INTO services (name, display_name, description, status, tags) VALUES
    ('api-gateway', 'API Gateway', 'Main API gateway service', 'healthy', ARRAY['production', 'api']),
    ('auth-service', 'Authentication Service', 'User authentication and authorization', 'healthy', ARRAY['production', 'api', 'security']),
    ('user-service', 'User Service', 'User management service', 'healthy', ARRAY['production', 'api']),
    ('payment-service', 'Payment Service', 'Payment processing service', 'healthy', ARRAY['production', 'api']),
    ('notification-service', 'Notification Service', 'Email and push notifications', 'degraded', ARRAY['production', 'api']),
    ('database-primary', 'Primary Database', 'Main PostgreSQL database', 'healthy', ARRAY['production', 'database']),
    ('cache-redis', 'Redis Cache', 'Redis caching layer', 'healthy', ARRAY['production', 'database']),
    ('frontend-web', 'Web Frontend', 'Main web application', 'healthy', ARRAY['production', 'frontend']);

-- Create a view for event statistics
CREATE VIEW event_statistics AS
SELECT 
    DATE_TRUNC('hour', created_at) as hour,
    service_name,
    level,
    COUNT(*) as event_count
FROM events
GROUP BY hour, service_name, level
ORDER BY hour DESC;

-- Create a view for service health overview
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