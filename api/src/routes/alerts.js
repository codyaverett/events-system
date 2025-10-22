import express from 'express';
import { query } from '../services/database.js';
import { logger } from '../services/logger.js';

const router = express.Router();

// Get alert statistics - MUST BE BEFORE /:id
router.get('/stats/summary', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) as total_alerts,
        COUNT(*) FILTER (WHERE is_active = true) as active_alerts,
        COUNT(*) FILTER (WHERE is_active = false) as resolved_alerts,
        COUNT(*) FILTER (WHERE severity = 'critical' AND is_active = true) as active_critical,
        COUNT(*) FILTER (WHERE severity = 'error' AND is_active = true) as active_error,
        COUNT(*) FILTER (WHERE severity = 'warning' AND is_active = true) as active_warning,
        AVG(
          EXTRACT(EPOCH FROM (COALESCE(resolved_at, NOW()) - triggered_at))
        ) as avg_resolution_time_seconds
      FROM alerts
      WHERE triggered_at > NOW() - INTERVAL '30 days'
    `);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Get all alerts
router.get('/', async (req, res, next) => {
  try {
    const {
      is_active,
      service_id,
      severity,
      limit = 100,
      offset = 0
    } = req.query;

    let queryText = `
      SELECT 
        a.*,
        s.name as service_name,
        s.display_name as service_display_name
      FROM alerts a
      JOIN services s ON a.service_id = s.id
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    if (is_active !== undefined) {
      queryParams.push(is_active === 'true');
      queryText += ` AND a.is_active = $${++paramCount}`;
    }

    if (service_id) {
      queryParams.push(service_id);
      queryText += ` AND a.service_id = $${++paramCount}`;
    }

    if (severity) {
      queryParams.push(severity);
      queryText += ` AND a.severity = $${++paramCount}`;
    }

    queryText += ' ORDER BY a.triggered_at DESC';
    
    queryParams.push(parseInt(limit));
    queryText += ` LIMIT $${++paramCount}`;
    queryParams.push(parseInt(offset));
    queryText += ` OFFSET $${++paramCount}`;

    const result = await query(queryText, queryParams);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Get single alert
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(`
      SELECT 
        a.*,
        s.name as service_name,
        s.display_name as service_display_name
      FROM alerts a
      JOIN services s ON a.service_id = s.id
      WHERE a.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create new alert
router.post('/', async (req, res, next) => {
  try {
    const {
      service_id,
      title,
      description,
      severity = 'warning',
      metadata,
      alert_type = 'manual'
    } = req.body;

    if (!service_id || !title) {
      return res.status(400).json({ 
        error: 'Service ID and title are required' 
      });
    }

    const result = await query(`
      INSERT INTO alerts 
        (service_id, title, description, severity, metadata, alert_type, is_active, triggered_at)
      VALUES ($1, $2, $3, $4, $5, $6, true, CURRENT_TIMESTAMP)
      RETURNING *
    `, [service_id, title, description, severity, metadata, alert_type]);

    const newAlert = result.rows[0];

    // Get service info
    const serviceResult = await query(
      'SELECT name FROM services WHERE id = $1',
      [service_id]
    );

    if (serviceResult.rows.length > 0) {
      // Create alert event
      await query(`
        INSERT INTO events 
          (service_name, event_type, level, title, message, metadata)
        VALUES ($1, 'alert', $2, $3, $4, $5)
      `, [
        serviceResult.rows[0].name,
        severity,
        title,
        description || `Alert triggered: ${title}`,
        { alert_id: newAlert.id, alert_type }
      ]);

      // Emit alert created event
      const io = req.app.get('io');
      io.emit('alert_created', {
        ...newAlert,
        service_name: serviceResult.rows[0].name
      });
      io.to(`service:${serviceResult.rows[0].name}`).emit('service_alert', newAlert);
    }

    logger.info(`New alert created: ${newAlert.id}`);
    res.status(201).json(newAlert);
  } catch (error) {
    next(error);
  }
});

// Resolve alert
router.patch('/:id/resolve', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { resolution_notes } = req.body;

    const result = await query(`
      UPDATE alerts 
      SET 
        is_active = false,
        resolved_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    const resolvedAlert = result.rows[0];

    // Get service info
    const serviceResult = await query(
      'SELECT name FROM services WHERE id = $1',
      [resolvedAlert.service_id]
    );

    if (serviceResult.rows.length > 0) {
      // Create resolution event
      await query(`
        INSERT INTO events 
          (service_name, event_type, level, title, message, metadata)
        VALUES ($1, 'alert_resolved', 'info', $2, $3, $4)
      `, [
        serviceResult.rows[0].name,
        `Alert resolved: ${resolvedAlert.title}`,
        resolution_notes || 'Alert has been resolved',
        { alert_id: resolvedAlert.id, resolved_at: resolvedAlert.resolved_at }
      ]);

      // Emit alert resolved event
      const io = req.app.get('io');
      io.emit('alert_resolved', resolvedAlert);
    }

    res.json(resolvedAlert);
  } catch (error) {
    next(error);
  }
});

// Delete alert
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM alerts WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({ message: 'Alert deleted successfully', id });
  } catch (error) {
    next(error);
  }
});

export default router;