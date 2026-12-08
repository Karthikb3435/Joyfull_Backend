const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'JOYFULL HITECH TRAVELS API',
      version: '1.0.0',
      description:
        'Production REST API for JOYFULL HITECH TRAVELS — Tour Packages, Destinations, Bookings, Razorpay Payments, Cloudinary Media, Customer Portal, and Admin CMS.',
      contact: {
        name: 'JOYFULL HITECH TRAVELS',
        email: env.EMAIL_FROM_ADDRESS,
      },
    },
    servers: [
      {
        url: `${env.BACKEND_URL}/api/v1`,
        description: `${env.NODE_ENV} server`,
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'jht_access_token',
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Service availability and database checks' },
      { name: 'Auth', description: 'Customer & Admin authentication' },
      { name: 'Destinations', description: 'Public destinations explorer' },
      { name: 'Packages', description: 'Public holiday packages & itineraries' },
      { name: 'Bookings', description: 'Customer booking workflow & vouchers' },
      { name: 'Payments', description: 'Razorpay checkout & webhook verification' },
      { name: 'Reviews', description: 'Verified customer trip reviews' },
      { name: 'Enquiries', description: 'Contact, custom trip & package enquiries' },
      { name: 'Users', description: 'Customer profile & password management' },
      { name: 'SiteConfig', description: 'Dynamic homepage banners, FAQs, testimonials, CMS pages & settings' },
      { name: 'Admin', description: 'Admin dashboard, CRUD, analytics & operations' },
    ],
  },
  apis: ['./src/routes/*.js'],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
