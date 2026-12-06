const swaggerJsdoc = require('swagger-jsdoc');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Lab 24 API',
            version: '1.0.0',
            description: 'Production-ready REST API (Koa + MongoDB)'
        },
        servers: [{ url: 'http://localhost:3000' }],
        components: {
            securitySchemes: {
                bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
            }
        }
    },
    apis: ['./routes/*.js', './controllers/*.js']
};

module.exports = swaggerJsdoc(options);