import express from 'express';
import { query } from '../services/database.js';
import { logger } from '../services/logger.js';
import { validateEvent } from '../middleware/validation.js';

const router = express.Router();

// Get event statistics - MUST BE BEFORE /:id
router.get('/stats/summary', async (req, res, next) => {
  try {
    const { period = '24h' } = req.query;

    const intervals = {
      '1h': '1 hour',
      '24h': '24 hours',
      '7d': '7 days',
      '30d': '30 days'
    };

    const interval = intervals[period] || '24 hours';

    const result = await query(`
      WITH time_filtered AS (
        SELECT * FROM events
        WHERE created_at > NOW() - INTERVAL '${interval}'
      )
      SELECT 
        COUNT(*) as total_events,
        COUNT(DISTINCT service_name) as unique_services,
        COUNT(*) FILTER (WHERE level = 'error' OR level = 'critical') as error_count,
        COUNT(*) FILTER (WHERE level = 'warning') as warning_count,
        COUNT(*) FILTER (WHERE level = 'info') as info_count
      FROM time_filtered
    `);

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Get all events with filters
router.get('/', async (req, res, next) => {
  try {
    const {
      service,
      level,
      tag,
      from,
      to,
      limit = 100,
      offset = 0,
      sort = 'created_at',
      order = 'DESC'
    } = req.query;

    let queryText = `
      SELECT 
        id,
        service_name,
        event_type,
        level,
        title,
        message,
        metadata,
        tags,
        source,
        correlation_id,
        created_at
      FROM events
      WHERE 1=1
    `;
    const queryParams = [];
    let paramCount = 0;

    if (service) {
      queryParams.push(service);
      queryText += ` AND service_name = $${++paramCount}`;
    }

    if (level) {
      queryParams.push(level);
      queryText += ` AND level = $${++paramCount}`;
    }

    if (tag) {
      queryParams.push(tag);
      queryText += ` AND $${++paramCount} = ANY(tags)`;
    }

    if (from) {
      queryParams.push(from);
      queryText += ` AND created_at >= $${++paramCount}`;
    }

    if (to) {
      queryParams.push(to);
      queryText += ` AND created_at <= $${++paramCount}`;
    }

    // Add sorting
    const validSortFields = ['created_at', 'level', 'service_name'];
    const validOrders = ['ASC', 'DESC'];
    
    if (validSortFields.includes(sort) && validOrders.includes(order.toUpperCase())) {
      queryText += ` ORDER BY ${sort} ${order.toUpperCase()}`;
    } else {
      queryText += ' ORDER BY created_at DESC';
    }

    // Add pagination
    queryParams.push(parseInt(limit));
    queryText += ` LIMIT $${++paramCount}`;
    queryParams.push(parseInt(offset));
    queryText += ` OFFSET $${++paramCount}`;

    const result = await query(queryText, queryParams);

    // Get total count for pagination
    const countParams = queryParams.slice(0, -2); // Remove limit and offset
    let countQuery = `
      SELECT COUNT(*) as total FROM events WHERE 1=1
    `;
    
    paramCount = 0;
    if (service) countQuery += ` AND service_name = $${++paramCount}`;
    if (level) countQuery += ` AND level = $${++paramCount}`;
    if (tag) countQuery += ` AND $${++paramCount} = ANY(tags)`;
    if (from) countQuery += ` AND created_at >= $${++paramCount}`;
    if (to) countQuery += ` AND created_at <= $${++paramCount}`;

    const countResult = await query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      data: result.rows,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get single event
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const result = await query(
      'SELECT * FROM events WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Create new event
router.post('/', validateEvent, async (req, res, next) => {
  try {
    const {
      service_name,
      event_type,
      level = 'info',
      title,
      message,
      metadata,
      tags,
      source,
      correlation_id
    } = req.body;

    const result = await query(
      `INSERT INTO events 
        (service_name, event_type, level, title, message, metadata, tags, source, correlation_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [service_name, event_type, level, title, message, metadata, tags, source, correlation_id]
    );

    const newEvent = result.rows[0];

    // Emit event to WebSocket clients
    const io = req.app.get('io');
    io.emit('new_event', newEvent);
    io.to(`service:${service_name}`).emit('service_event', newEvent);

    logger.info(`New event created: ${newEvent.id}`);
    res.status(201).json(newEvent);
  } catch (error) {
    next(error);
  }
});

// Update event tags
router.patch('/:id/tags', validateEvent, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tags } = req.body;

    const result = await query(
      'UPDATE events SET tags = $2 WHERE id = $1 RETURNING *',
      [id, tags]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// Delete event
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM events WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({ message: 'Event deleted successfully', id });
  } catch (error) {
    next(error);
  }
});

export default router;