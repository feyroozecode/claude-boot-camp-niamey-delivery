const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Niamey Delivery API',
      version: '1.0.0',
      description: 'API de mise en relation client-livreur — Niamey, Niger',
      contact: { name: 'AlfajarSoft' },
    },
    servers: [{ url: '/api', description: 'Serveur principal' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            phone: { type: 'string', example: '+22796000001' },
            name: { type: 'string' },
            role: { type: 'string', enum: ['client', 'livreur', 'admin'] },
            status: { type: 'string', enum: ['pending', 'active', 'rejected'] },
            district: { type: 'string' },
            vehicleType: { type: 'string', enum: ['moto', 'velo', 'voiture'] },
            rating: { type: 'number' },
            totalDeliveries: { type: 'number' },
            isAvailable: { type: 'boolean' },
          },
        },
        Order: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            clientId: { type: 'string' },
            driverId: { type: 'string' },
            description: { type: 'string', maxLength: 200 },
            fromDistrict: { type: 'string' },
            toDistrict: { type: 'string' },
            fromAddress: { type: 'string' },
            toAddress: { type: 'string' },
            recipientPhone: { type: 'string' },
            timeSlot: { type: 'string', enum: ['8h-10h', '10h-12h', '14h-16h', '16h-18h'] },
            price: { type: 'number' },
            distance: { type: 'number' },
            status: { type: 'string', enum: ['pending', 'assigned', 'picked', 'delivered', 'cancelled', 'no_driver'] },
            confirmationCode: { type: 'string' },
            statusTimeline: {
              type: 'array',
              items: {
                type: 'object',
                properties: { status: { type: 'string' }, at: { type: 'string', format: 'date-time' } },
              },
            },
          },
        },
        Payment: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            orderId: { type: 'string' },
            amount: { type: 'number' },
            method: { type: 'string', enum: ['cash', 'mobile_money'] },
            status: { type: 'string', enum: ['pending', 'confirmed'] },
            platformFee: { type: 'number' },
            driverAmount: { type: 'number' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
      },
    },
    tags: [
      { name: 'Auth', description: 'Authentification OTP + JWT' },
      { name: 'Districts', description: 'Quartiers et calcul de prix' },
      { name: 'Orders', description: 'Commandes de livraison' },
      { name: 'Payments', description: 'Paiements' },
      { name: 'Ratings', description: 'Notation des livreurs' },
      { name: 'Drivers', description: 'Disponibilité et dashboard livreur' },
      { name: 'Admin', description: 'Validation livreurs et paiements (admin uniquement)' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
