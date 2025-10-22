import express from 'express';
import { query } from '../services/database.js';
import { logger } from '../services/logger.js';

const router = express.Router();

// Get all services
router.get('/', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT 
        s.*,
        COUNT(DISTINCT e.id) FILTER (WHERE e.created_at > NOW() - INTERVAL '1 hour') as events_last_hour,
        COUNT(DISTINCT a.id) FILTER (WHERE a.is_active = true) as active_alerts
      FROM services s
      LEFT JOIN events e ON s.name = e.service_name
      LEFT JOIN alerts a ON s.id = a.service_id
      GROUP BY s.id
      ORDER BY s.name
    `);

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// Get service by ID or name
router.get('/:identifier', async (req, res, next) => {
  try {
    const { identifier } = req.params;
    
    // Try to find by ID first, then by name
    const result = await query(`
      SELECT 
        s.*,
        COUNT(DISTINCT e.id) FILTER (WHERE e.created_at > NOW() - INTERVAL '1 hour') as events_last_hour,
        COUNT(DISTINCT a.id) FILTER (WHERE a.is_active = true) as active_alerts,
        array_agg(DISTINCT a.*) FILTER (WHERE a.is_active = true) as alerts
      FROM services s
      LEFT JOIN events e ON s.name = e.service_name
      LEFT JOIN alerts a ON s.id = a.service_id
      WHERE s.id = $1 OR s.name = $2
      GROUP BY s.id
    `, [identifier, identifier]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create new service
router.post('/', async (req, res, next) => {
  try {
    const {
      name,
      display_name,
      description,
      health_check_url,
      metadata,
      tags
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Service name is required' });
    }

    const result = await query(`
      INSERT INTO services 
        (name, display_name, description, health_check_url, metadata, tags, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'unknown')
      RETURNING *
    `, [name, display_name || name, description, health_check_url, metadata, tags]);

    const newService = result.rows[0];
    
    // Emit service created event
    const io = req.app.get('io');
    io.emit('service_created', newService);

    logger.info(`New service registered: ${name}`);
    res.status(201).json(newService);
  } catch (error) {
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ error: 'Service with this name already exists' });
    }
    next(error);
  }
});

// Update service
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      display_name,
      description,
      health_check_url,
      metadata,
      tags
    } = req.body;

    const result = await query(`
      UPDATE services 
      SET 
        display_name = COALESCE($2, display_name),
        description = COALESCE($3, description),
        health_check_url = COALESCE($4, health_check_url),
        metadata = COALESCE($5, metadata),
        tags = COALESCE($6, tags),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id, display_name, description, health_check_url, metadata, tags]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Update service status
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['healthy', 'degraded', 'down', 'unknown'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ 
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
      });
    }

    const result = await query(`
      UPDATE services 
      SET 
        status = $2,
        last_seen = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `, [id, status]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const updatedService = result.rows[0];

    // Emit status change event
    const io = req.app.get('io');
    io.emit('service_status_changed', {
      service: updatedService,
      previousStatus: req.body.previousStatus,
      newStatus: status
    });

    res.json(updatedService);
  } catch (error) {
    next(error);
  }
});

// Delete service
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM services WHERE id = $1 RETURNING name',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }

    res.json({ 
      message: 'Service deleted successfully', 
      service: result.rows[0].name 
    });
  } catch (error) {
    next(error);
  }
});

// Get service health overview
router.get('/health/overview', async (req, res, next) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) as total_services,
        COUNT(*) FILTER (WHERE status = 'healthy') as healthy,
        COUNT(*) FILTER (WHERE status = 'degraded') as degraded,
        COUNT(*) FILTER (WHERE status = 'down') as down,
        COUNT(*) FILTER (WHERE status = 'unknown') as unknown,
        COUNT(*) FILTER (WHERE last_seen > NOW() - INTERVAL '5 minutes') as recently_active
      FROM services
    `);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

export default router;