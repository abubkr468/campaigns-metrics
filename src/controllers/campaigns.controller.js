const { getGoogleCampaigns } = require('../services/google.service');
const { getShopifyCampaigns, getShopifyOrders } = require('../services/shopify.service');
const { getMetaCampaigns } = require('../services/meta.service');

async function handleGetGoogleCampaigns(req, res) {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({
      message: 'startDate and endDate are required (format: YYYY-MM-DD or Unix timestamp)',
    });
  }

  try {
    const campaigns = await getGoogleCampaigns(startDate, endDate);
    return res.json(campaigns);
  } catch (error) {
    console.error('[metrics-v2] Error fetching Google campaigns:', error);
    return res.status(500).json({
      message: 'Failed to fetch Google campaigns',
      error: error?.message || String(error),
    });
  }
}

async function handleGetShopifyCampaigns(req, res) {
  const { startDate, endDate, type = 'products' } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({
      message: 'startDate and endDate are required (format: YYYY-MM-DD or Unix timestamp)',
    });
  }

  // Validate type parameter
  if (type !== 'products' && type !== 'orders') {
    return res.status(400).json({
      message: 'type parameter must be either "products" or "orders"',
    });
  }

  try {
    let campaigns;
    if (type === 'orders') {
      campaigns = await getShopifyOrders(startDate, endDate);
    } else {
      campaigns = await getShopifyCampaigns(startDate, endDate);
    }
    return res.json(campaigns);
  } catch (error) {
    console.error('[metrics-v2] Error fetching Shopify data:', error);
    return res.status(500).json({
      message: `Failed to fetch Shopify ${type}`,
      error: error?.message || String(error),
    });
  }
}

async function handleGetMetaCampaigns(req, res) {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({
      message: 'startDate and endDate are required (format: YYYY-MM-DD or Unix timestamp)',
    });
  }

  try {
    const campaigns = await getMetaCampaigns(startDate, endDate);
    return res.json(campaigns);
  } catch (error) {
    console.error('[metrics-v2] Error fetching Meta campaigns:', error);
    return res.status(500).json({
      message: 'Failed to fetch Meta campaigns',
      error: error?.message || String(error),
    });
  }
}

module.exports = {
  handleGetGoogleCampaigns,
  handleGetShopifyCampaigns,
  handleGetMetaCampaigns,
};


