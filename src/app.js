const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const campaignsRouter = require('./routes/campaigns.routes');
const swaggerDocument = require('./docs/swagger');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

// CORS configuration
app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());


app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.use('/campaigns', campaignsRouter);

module.exports = app;


