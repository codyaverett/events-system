import express from 'express';
import { query } from '../services/database.js';
import { logger } from '../services/logger.js';

const router = express.Router();

// Get metrics for a service
router.get('/service/:serviceId', async (req, res, next) => {
  try {
    const { serviceId } = req.params;
    const { 
      from,
      to,
      limit = 100,
      interval = '5m' // 5m, 15m, 1h, 1d
    } = req.query;

    let queryText = `
      SELECT 
        id,
        service_id,
        cpu_usage,
        memory_usage,
        disk_usage,
        request_count,
        error_rate,
        response_time_ms,
        custom_metrics,
        recorded_at
      FROM service_metrics
      WHERE service_id = $1
    `;
    const queryParams = [serviceId];
    let paramCount = 1;

    if (from) {
      queryParams.push(from);
      queryText += ` AND recorded_at >= $${++paramCount}`;
    }

    if (to) {
      queryParams.push(to);
      queryText += ` AND recorded_at <= $${++paramCount}`;
    }

    queryText += ' ORDER BY recorded_at DESC';
    
    queryParams.push(limit);
    queryText += ` LIMIT $${++paramCount}`;

    const result = await query(queryText, queryParams);

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Record new metrics
router.post('/service/:serviceId', async (req, res, next) => {
  try {
    const { serviceId } = req.params;
    const {
      cpu_usage,
      memory_usage,
      disk_usage,
      request_count,
      error_rate,
      response_time_ms,
      custom_metrics
    } = req.body;

    // Check if service exists
    const serviceCheck = await query(
      'SELECT id, name FROM services WHERE id = $1',
      [serviceId]
    );

    if (serviceCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const serviceName = serviceCheck.rows[0].name;

    // Insert metrics
    const result = await query(`
      INSERT INTO service_metrics 
        (service_id, cpu_usage, memory_usage, disk_usage, request_count, error_rate, response_time_ms, custom_metrics)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [serviceId, cpu_usage, memory_usage, disk_usage, request_count, error_rate, response_time_ms, custom_metrics]);

    const newMetrics = result.rows[0];

    // Update service last_seen
    await query(
      'UPDATE services SET last_seen = CURRENT_TIMESTAMP WHERE id = $1',
      [serviceId]
    );

    // Check for threshold violations and create alerts if needed
    if (cpu_usage > 80) {
      await createMetricAlert(serviceId, 'cpu_high', 'error', 
        `High CPU usage: ${cpu_usage}%`, 80, cpu_usage);
    }

    if (memory_usage > 85) {
      await createMetricAlert(serviceId, 'memory_high', 'error',
        `High memory usage: ${memory_usage}%`, 85, memory_usage);
    }

    if (error_rate > 5) {
      await createMetricAlert(serviceId, 'error_rate_high', 'warning',
        `High error rate: ${error_rate}%`, 5, error_rate);
    }

    // Emit metrics update
    const io = req.app.get('io');
    io.to(`service:${serviceName}`).emit('metrics_updated', newMetrics);

    res.status(201).json(newMetrics);
  } catch (error) {
    next(error);
  }
});

// Get aggregated metrics
router.get('/aggregate', async (req, res, next) => {
  try {
    const { 
      interval = '1h', // 1h, 24h, 7d, 30d
      groupBy = 'service' // service, time
    } = req.query;

    const intervals = {
      '1h': '1 hour',
      '24h': '24 hours',
      '7d': '7 days',
      '30d': '30 days'
    };

    const selectedInterval = intervals[interval] || '1 hour';

    let queryText;
    
    if (groupBy === 'service') {
      queryText = `
        SELECT 
          s.name as service_name,
          s.display_name,
          AVG(sm.cpu_usage) as avg_cpu,
          AVG(sm.memory_usage) as avg_memory,
          AVG(sm.disk_usage) as avg_disk,
          SUM(sm.request_count) as total_requests,
          AVG(sm.error_rate) as avg_error_rate,
          AVG(sm.response_time_ms) as avg_response_time,
          COUNT(*) as data_points,
          MAX(sm.recorded_at) as last_updated
        FROM service_metrics sm
        JOIN services s ON sm.service_id = s.id
        WHERE sm.recorded_at > NOW() - INTERVAL '${selectedInterval}'
        GROUP BY s.name, s.display_name
        ORDER BY s.name
      `;
    } else {
      queryText = `
        SELECT 
          DATE_TRUNC('hour', recorded_at) as time_bucket,
          AVG(cpu_usage) as avg_cpu,
          AVG(memory_usage) as avg_memory,
          AVG(disk_usage) as avg_disk,
          SUM(request_count) as total_requests,
          AVG(error_rate) as avg_error_rate,
          AVG(response_time_ms) as avg_response_time,
          COUNT(DISTINCT service_id) as services_reporting
        FROM service_metrics
        WHERE recorded_at > NOW() - INTERVAL '${selectedInterval}'
        GROUP BY time_bucket
        ORDER BY time_bucket DESC
      `;
    }

    const result = await query(queryText);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Get latest metrics for all services
router.get('/latest', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT DISTINCT ON (s.id)
        s.id as service_id,
        s.name as service_name,
        s.display_name,
        s.status,
        sm.cpu_usage,
        sm.memory_usage,
        sm.disk_usage,
        sm.request_count,
        sm.error_rate,
        sm.response_time_ms,
        sm.custom_metrics,
        sm.recorded_at
      FROM services s
      LEFT JOIN service_metrics sm ON s.id = sm.service_id
      ORDER BY s.id, sm.recorded_at DESC NULLS LAST
    `);

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Helper function to create metric-based alerts
async function createMetricAlert(serviceId, alertType, severity, title, threshold, current) {
  try {
    // Check if similar active alert exists
    const existingAlert = await query(`
      SELECT id FROM alerts 
      WHERE service_id = $1 
        AND alert_type = $2 
        AND is_active = true
    `, [serviceId, alertType]);

    if (existingAlert.rows.length === 0) {
      await query(`
        INSERT INTO alerts 
          (service_id, alert_type, severity, title, description, threshold_value, current_value)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        serviceId,
        alertType,
        severity,
        title,
        `Threshold exceeded: ${current} > ${threshold}`,
        threshold,
        current
      ]);

      logger.warn(`Metric alert created: ${title} for service ${serviceId}`);
    }
  } catch (error) {
    logger.error('Failed to create metric alert:', error);
  }
}

export default router;