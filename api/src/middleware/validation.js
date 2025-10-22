import Joi from 'joi';

const eventSchema = Joi.object({
  service_name: Joi.string().max(100).required(),
  event_type: Joi.string().max(50).required(),
  level: Joi.string().valid('debug', 'info', 'warning', 'error', 'critical').default('info'),
  title: Joi.string().max(255).required(),
  message: Joi.string().allow('').optional(),
  metadata: Joi.object().optional(),
  tags: Joi.array().items(Joi.string()).optional(),
  source: Joi.string().max(100).optional(),
  correlation_id: Joi.string().max(100).optional()
});

export const validateEvent = (req, res, next) => {
  const { error } = eventSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation failed',
      message: error.details[0].message,
      details: error.details
    });
  }
  
  next();
};

export default {
  validateEvent
};