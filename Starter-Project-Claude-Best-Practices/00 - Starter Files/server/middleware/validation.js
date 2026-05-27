const Joi = require('joi');

const markdownSchema = Joi.object({
  content: Joi.string().required().max(100000),
  theme: Joi.string().valid('default', 'dark', 'blue', 'green').default('default'),
  enhance: Joi.boolean().default(false)
});

const validateMarkdown = (req, res, next) => {
  const { error, value } = markdownSchema.validate(req.body);
  
  if (error) {
    return res.status(400).json({
      error: 'Validation error',
      details: error.details.map(d => d.message)
    });
  }
  
  req.body = value;
  next();
};

const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
};

module.exports = {
  validateMarkdown,
  sanitizeInput
};