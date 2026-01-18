module.exports = {
  openapi: '3.0.0',
  info: {
    title: 'Metrics V2 API',
    version: '1.0.0',
    description: 'Standalone metrics backend to fetch campaigns from Google, Meta, and Shopify',
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Development server',
    },
  ],
  paths: {
    '/campaigns/google': {
      get: {
        summary: 'Get Google Ads campaigns',
        description: 'Fetches Google Ads campaigns with metrics for the specified date range',
        tags: ['Campaigns'],
        parameters: [
          {
            name: 'startDate',
            in: 'query',
            required: true,
            description: 'Start date in YYYY-MM-DD format or Unix timestamp',
            schema: {
              type: 'string',
              example: '2024-01-01',
            },
          },
          {
            name: 'endDate',
            in: 'query',
            required: true,
            description: 'End date in YYYY-MM-DD format or Unix timestamp',
            schema: {
              type: 'string',
              example: '2024-01-31',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Successful response',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/components/schemas/Campaign',
                  },
                },
              },
            },
          },
          '400': {
            description: 'Bad request - missing required parameters',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '500': {
            description: 'Internal server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/campaigns/meta': {
      get: {
        summary: 'Get Meta (Facebook) Ads campaigns',
        description: 'Fetches Meta/Facebook Ads campaigns with metrics for the specified date range',
        tags: ['Campaigns'],
        parameters: [
          {
            name: 'startDate',
            in: 'query',
            required: true,
            description: 'Start date in YYYY-MM-DD format or Unix timestamp',
            schema: {
              type: 'string',
              example: '2024-01-01',
            },
          },
          {
            name: 'endDate',
            in: 'query',
            required: true,
            description: 'End date in YYYY-MM-DD format or Unix timestamp',
            schema: {
              type: 'string',
              example: '2024-01-31',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Successful response',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/components/schemas/Campaign',
                  },
                },
              },
            },
          },
          '400': {
            description: 'Bad request - missing required parameters',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '500': {
            description: 'Internal server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/campaigns/shopify': {
      get: {
        summary: 'Get Shopify campaigns/products',
        description: 'Fetches Shopify products or orders aggregated as campaigns for the specified date range',
        tags: ['Campaigns'],
        parameters: [
          {
            name: 'startDate',
            in: 'query',
            required: true,
            description: 'Start date in YYYY-MM-DD format or Unix timestamp',
            schema: {
              type: 'string',
              example: '2024-01-01',
            },
          },
          {
            name: 'endDate',
            in: 'query',
            required: true,
            description: 'End date in YYYY-MM-DD format or Unix timestamp',
            schema: {
              type: 'string',
              example: '2024-01-31',
            },
          },
          {
            name: 'type',
            in: 'query',
            required: false,
            description: 'Type of data to fetch: "products" or "orders"',
            schema: {
              type: 'string',
              enum: ['products', 'orders'],
              default: 'products',
            },
          },
        ],
        responses: {
          '200': {
            description: 'Successful response',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    $ref: '#/components/schemas/Campaign',
                  },
                },
              },
            },
          },
          '400': {
            description: 'Bad request - missing required parameters or invalid type',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '500': {
            description: 'Internal server error',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Campaign: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Campaign/product ID',
          },
          name: {
            type: 'string',
            description: 'Campaign/product name',
          },
          status: {
            type: 'string',
            enum: ['ACTIVE', 'PAUSED', 'REMOVED', 'UNKNOWN'],
            description: 'Campaign status',
          },
          spend: {
            type: 'number',
            description: 'Total spend',
          },
          clicks: {
            type: 'number',
            description: 'Total clicks',
          },
          impressions: {
            type: 'number',
            description: 'Total impressions',
          },
          conversions: {
            type: 'number',
            description: 'Total conversions',
          },
          conversionValue: {
            type: 'number',
            description: 'Total conversion value',
          },
          purchases: {
            type: 'number',
            description: 'Total purchases',
          },
          revenue: {
            type: 'number',
            description: 'Total revenue',
          },
          cpc: {
            type: 'number',
            description: 'Cost per click',
          },
          ctr: {
            type: 'number',
            description: 'Click-through rate (%)',
          },
          cpa: {
            type: 'number',
            description: 'Cost per acquisition',
          },
          cvr: {
            type: 'number',
            description: 'Conversion rate (%)',
          },
          roas: {
            type: 'number',
            description: 'Return on ad spend',
          },
          date: {
            type: 'string',
            format: 'date',
            description: 'Date of the metrics',
          },
          quantity: {
            type: 'number',
            description: 'Product quantity (Shopify only)',
          },
          orders: {
            type: 'number',
            description: 'Number of orders (Shopify only)',
          },
          aov: {
            type: 'number',
            description: 'Average order value (Shopify only)',
          },
          unitsPerOrder: {
            type: 'number',
            description: 'Units per order (Shopify only)',
          },
        },
      },
      Error: {
        type: 'object',
        properties: {
          message: {
            type: 'string',
            description: 'Error message',
          },
          error: {
            type: 'string',
            description: 'Detailed error information',
          },
        },
      },
    },
  },
};

