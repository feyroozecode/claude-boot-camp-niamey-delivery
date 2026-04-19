const { ZodError } = require('zod');

const validate = (schema, source = 'body') => (req, res, next) => {
  try {
    req[source] = schema.parse(req[source]);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const errors = err.errors.map(e => ({ path: e.path.join('.'), msg: e.message }));
      return res.status(400).json({ success: false, message: 'Données invalides', errors });
    }
    next(err);
  }
};

module.exports = { validate };
