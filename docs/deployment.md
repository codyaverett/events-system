# Deployment Guide

## Overview

This guide covers deployment options for the Event Dashboard system, including Docker, Kubernetes, and cloud platforms.

## Prerequisites

- Docker 20.10+ or Podman 4.0+
- Docker Compose 2.0+ or Podman Compose
- 4GB RAM minimum (8GB recommended)
- 10GB free disk space
- Ports 3000, 5000, 5432 available

## Development Deployment

### Quick Start

```bash
# Clone repository
git clone https://github.com/yourusername/event-dash.git
cd event-dash

# Build and start all services
make build
make up

# Access services
# Dashboard: http://localhost:3000
# API: http://localhost:5000
# Database: localhost:5432
```

### Development Mode

For hot-reload development:

```bash
make dev
```

This starts all services with volume mounts for live code updates.

## Production Deployment

### Using Docker Compose

#### 1. Environment Configuration

Create production environment file:

```bash
cp .env.example .env.prod
```

Edit `.env.prod`:
```env
# API Configuration
NODE_ENV=production
PORT=5000
DB_HOST=postgres
DB_PORT=5432
DB_NAME=eventdash
DB_USER=eventdash
DB_PASSWORD=<strong_password>
JWT_SECRET=<random_secret_key>
CORS_ORIGIN=https://your-domain.com

# Dashboard Configuration  
VITE_API_URL=https://api.your-domain.com
VITE_WS_URL=wss://api.your-domain.com

# Database Configuration
POSTGRES_USER=eventdash
POSTGRES_PASSWORD=<strong_password>
POSTGRES_DB=eventdash
```

#### 2. Create Production Docker Compose Override

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  postgres:
    restart: always
    volumes:
      - postgres_data_prod:/var/lib/postgresql/data
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}

  api:
    restart: always
    environment:
      NODE_ENV: production
      DB_PASSWORD: ${DB_PASSWORD}
      JWT_SECRET: ${JWT_SECRET}

  dashboard:
    restart: always
    environment:
      VITE_API_URL: ${VITE_API_URL}
      VITE_WS_URL: ${VITE_WS_URL}

volumes:
  postgres_data_prod:
    driver: local
```

#### 3. Deploy

```bash
# Build production images
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# Start services
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### Using Podman

Podman deployment for rootless containers:

```bash
# Start with Podman Compose
podman-compose up -d

# Or use Make commands
make podman-up

# Check pod status
podman pod ps

# View logs
podman-compose logs -f
```

## Kubernetes Deployment

### 1. Create Namespace

```yaml
# namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: event-dash
```

### 2. ConfigMap

```yaml
# configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: event-dash-config
  namespace: event-dash
data:
  NODE_ENV: "production"
  API_PORT: "5000"
  DB_HOST: "postgres-service"
  DB_PORT: "5432"
  DB_NAME: "eventdash"
```

### 3. Secrets

```yaml
# secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: event-dash-secrets
  namespace: event-dash
type: Opaque
data:
  db-password: <base64_encoded_password>
  jwt-secret: <base64_encoded_secret>
```

### 4. PostgreSQL Deployment

```yaml
# postgres.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: event-dash
spec:
  serviceName: postgres-service
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        env:
        - name: POSTGRES_DB
          value: eventdash
        - name: POSTGRES_USER
          value: eventdash
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: event-dash-secrets
              key: db-password
        ports:
        - containerPort: 5432
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: postgres-storage
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 10Gi
---
apiVersion: v1
kind: Service
metadata:
  name: postgres-service
  namespace: event-dash
spec:
  selector:
    app: postgres
  ports:
  - port: 5432
    targetPort: 5432
```

### 5. API Deployment

```yaml
# api.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: event-dash
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
      - name: api
        image: event-dash-api:latest
        env:
        - name: NODE_ENV
          valueFrom:
            configMapKeyRef:
              name: event-dash-config
              key: NODE_ENV
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: event-dash-secrets
              key: db-password
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: event-dash-secrets
              key: jwt-secret
        ports:
        - containerPort: 5000
        livenessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: api-service
  namespace: event-dash
spec:
  selector:
    app: api
  ports:
  - port: 5000
    targetPort: 5000
```

### 6. Dashboard Deployment

```yaml
# dashboard.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: dashboard
  namespace: event-dash
spec:
  replicas: 2
  selector:
    matchLabels:
      app: dashboard
  template:
    metadata:
      labels:
        app: dashboard
    spec:
      containers:
      - name: dashboard
        image: event-dash-dashboard:latest
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: dashboard-service
  namespace: event-dash
spec:
  selector:
    app: dashboard
  ports:
  - port: 80
    targetPort: 80
```

### 7. Ingress

```yaml
# ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: event-dash-ingress
  namespace: event-dash
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
    nginx.ingress.kubernetes.io/websocket-services: "api-service"
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  tls:
  - hosts:
    - dashboard.your-domain.com
    - api.your-domain.com
    secretName: event-dash-tls
  rules:
  - host: dashboard.your-domain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: dashboard-service
            port:
              number: 80
  - host: api.your-domain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api-service
            port:
              number: 5000
```

### 8. Deploy to Kubernetes

```bash
# Apply configurations
kubectl apply -f namespace.yaml
kubectl apply -f configmap.yaml
kubectl apply -f secrets.yaml
kubectl apply -f postgres.yaml
kubectl apply -f api.yaml
kubectl apply -f dashboard.yaml
kubectl apply -f ingress.yaml

# Check deployment status
kubectl get all -n event-dash

# View logs
kubectl logs -f deployment/api -n event-dash
```

## Cloud Deployments

### AWS ECS

1. **Build and push images to ECR:**
```bash
# Authenticate with ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $ECR_URI

# Build and tag images
docker build -t event-dash-api ./api
docker tag event-dash-api:latest $ECR_URI/event-dash-api:latest

# Push images
docker push $ECR_URI/event-dash-api:latest
```

2. **Create ECS task definition:**
```json
{
  "family": "event-dash",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "containerDefinitions": [
    {
      "name": "api",
      "image": "${ECR_URI}/event-dash-api:latest",
      "portMappings": [
        {
          "containerPort": 5000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {"name": "NODE_ENV", "value": "production"}
      ],
      "secrets": [
        {
          "name": "DB_PASSWORD",
          "valueFrom": "arn:aws:secretsmanager:region:account:secret:db-password"
        }
      ]
    }
  ]
}
```

3. **Create ECS service with ALB**

### Google Cloud Run

1. **Build and push to GCR:**
```bash
# Configure Docker for GCR
gcloud auth configure-docker

# Build and tag
docker build -t gcr.io/$PROJECT_ID/event-dash-api ./api

# Push
docker push gcr.io/$PROJECT_ID/event-dash-api
```

2. **Deploy to Cloud Run:**
```bash
gcloud run deploy event-dash-api \
  --image gcr.io/$PROJECT_ID/event-dash-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars NODE_ENV=production \
  --set-secrets DB_PASSWORD=db-password:latest
```

### Azure Container Instances

```bash
# Create resource group
az group create --name event-dash-rg --location eastus

# Create container registry
az acr create --resource-group event-dash-rg --name eventdashacr --sku Basic

# Push images
az acr build --registry eventdashacr --image event-dash-api ./api

# Deploy container
az container create \
  --resource-group event-dash-rg \
  --name event-dash-api \
  --image eventdashacr.azurecr.io/event-dash-api:latest \
  --dns-name-label event-dash-api \
  --ports 5000 \
  --environment-variables NODE_ENV=production \
  --secure-environment-variables DB_PASSWORD=$DB_PASSWORD
```

## Reverse Proxy Configuration

### Nginx

```nginx
# /etc/nginx/sites-available/event-dash
upstream api {
    server localhost:5000;
}

upstream dashboard {
    server localhost:3000;
}

server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # Dashboard
    location / {
        proxy_pass http://dashboard;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API
    location /api {
        proxy_pass http://api;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Traefik

```yaml
# docker-compose.traefik.yml
version: '3.8'

services:
  traefik:
    image: traefik:v2.9
    command:
      - --api.insecure=true
      - --providers.docker=true
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --certificatesresolvers.myresolver.acme.tlschallenge=true
      - --certificatesresolvers.myresolver.acme.email=admin@your-domain.com
      - --certificatesresolvers.myresolver.acme.storage=/letsencrypt/acme.json
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - ./letsencrypt:/letsencrypt
    networks:
      - event-dash-network

  api:
    labels:
      - traefik.enable=true
      - traefik.http.routers.api.rule=Host(`api.your-domain.com`)
      - traefik.http.routers.api.entrypoints=websecure
      - traefik.http.routers.api.tls.certresolver=myresolver

  dashboard:
    labels:
      - traefik.enable=true
      - traefik.http.routers.dashboard.rule=Host(`dashboard.your-domain.com`)
      - traefik.http.routers.dashboard.entrypoints=websecure
      - traefik.http.routers.dashboard.tls.certresolver=myresolver
```

## Monitoring & Logging

### Prometheus Metrics

Add Prometheus metrics endpoint to API:

```javascript
// api/src/metrics.js
import promClient from 'prom-client';

const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });

// Custom metrics
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  registers: [register]
});

export { register, httpRequestDuration };
```

### ELK Stack Integration

```yaml
# docker-compose.elk.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.5.0
    environment:
      - discovery.type=single-node
      - ES_JAVA_OPTS=-Xms512m -Xmx512m
    volumes:
      - es_data:/usr/share/elasticsearch/data

  logstash:
    image: docker.elastic.co/logstash/logstash:8.5.0
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    depends_on:
      - elasticsearch

  kibana:
    image: docker.elastic.co/kibana/kibana:8.5.0
    ports:
      - "5601:5601"
    depends_on:
      - elasticsearch

volumes:
  es_data:
```

## Security Hardening

### 1. Environment Variables

Never commit sensitive data. Use secret management:

```bash
# Use Docker secrets
echo "password" | docker secret create db_password -

# Reference in compose file
services:
  api:
    secrets:
      - db_password
    environment:
      DB_PASSWORD_FILE: /run/secrets/db_password
```

### 2. Network Isolation

```yaml
# docker-compose.secure.yml
networks:
  frontend:
    driver: bridge
  backend:
    driver: bridge
    internal: true

services:
  dashboard:
    networks:
      - frontend

  api:
    networks:
      - frontend
      - backend

  postgres:
    networks:
      - backend
```

### 3. Resource Limits

```yaml
services:
  api:
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M
```

### 4. Health Checks

```yaml
services:
  api:
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

## Backup & Disaster Recovery

### Automated Backups

```bash
#!/bin/bash
# backup.sh

# Variables
BACKUP_DIR="/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_CONTAINER="event-dash-db"

# Create backup
docker exec $DB_CONTAINER pg_dump -U eventdash eventdash > $BACKUP_DIR/backup_$TIMESTAMP.sql

# Upload to S3
aws s3 cp $BACKUP_DIR/backup_$TIMESTAMP.sql s3://your-backup-bucket/

# Keep only last 30 days locally
find $BACKUP_DIR -name "backup_*.sql" -mtime +30 -delete
```

### Restore Process

```bash
# Restore from backup
docker exec -i event-dash-db psql -U eventdash eventdash < backup.sql

# Verify restoration
docker exec event-dash-db psql -U eventdash -c "SELECT COUNT(*) FROM events;"
```

## Performance Tuning

### PostgreSQL Optimization

```sql
-- postgresql.conf adjustments
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
```

### Node.js Optimization

```javascript
// PM2 ecosystem file
module.exports = {
  apps: [{
    name: 'event-dash-api',
    script: './src/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production'
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

## Troubleshooting

### Common Issues

1. **Container fails to start**
   ```bash
   # Check logs
   docker-compose logs api
   
   # Inspect container
   docker inspect event-dash-api
   ```

2. **Database connection issues**
   ```bash
   # Test connection
   docker exec event-dash-api nc -zv postgres 5432
   
   # Check database logs
   docker-compose logs postgres
   ```

3. **WebSocket connection failures**
   ```bash
   # Check CORS settings
   # Ensure proxy forwards WebSocket headers
   # Check firewall rules for WebSocket ports
   ```

4. **High memory usage**
   ```bash
   # Check memory stats
   docker stats
   
   # Limit memory usage
   docker-compose up -d --scale api=2 --memory=1g
   ```

## Maintenance

### Rolling Updates

```bash
# Build new image
docker build -t event-dash-api:v2 ./api

# Update service with zero downtime
docker service update --image event-dash-api:v2 api

# Rollback if needed
docker service rollback api
```

### Log Rotation

```yaml
# docker-compose.yml
services:
  api:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```