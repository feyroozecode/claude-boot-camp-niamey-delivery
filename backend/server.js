require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const swaggerUi = require('swagger-ui-express');

const connectDB = require('./src/config/db');
const { errorHandler } = require('./src/middleware/errorHandler');
const swaggerSpec = require('./src/config/swagger');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === 'test' ? 'silent' : 'dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/districts', require('./src/routes/districts'));
app.use('/api/orders', require('./src/routes/orders'));
app.use('/api/payments', require('./src/routes/payments'));
app.use('/api/ratings', require('./src/routes/ratings'));
app.use('/api/drivers', require('./src/routes/drivers'));
app.use('/api/admin', require('./src/routes/admin'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Swagger UI — disponible uniquement hors production
if (process.env.NODE_ENV !== 'production') {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customSiteTitle: 'Niamey Delivery API',
    swaggerOptions: { persistAuthorization: true },
  }));
  app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));
}

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
