const { GoogleAdsApi } = require('google-ads-api');
const dotenv = require('dotenv');
const { formatDate } = require('../utils/date');
const { normalizeCampaigns } = require('../utils/normalizer');


dotenv.config();

const adsClient = new GoogleAdsApi({
  client_id: process.env.GOOGLE_CLIENT_ID,
  client_secret: process.env.GOOGLE_CLIENT_SECRET,
  developer_token: process.env.GOOGLE_DEVELOPER_TOKEN,
});


async function getGoogleCampaigns(startDate, endDate) {
  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);

  const customerId = (process.env.GOOGLE_CUSTOMER_ID || '').replace(/-/g, '');
  const managerId = process.env.GOOGLE_MANAGER_ID 
    ? (process.env.GOOGLE_MANAGER_ID || '').replace(/-/g, '')
    : undefined;


  try {
    const customer = adsClient.Customer({
      customer_id: customerId,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      login_customer_id: managerId || undefined, // Ensure undefined, not empty string
    });

    const campaignsList = await customer.report({
      entity: 'campaign',
      attributes: ['campaign.id', 'campaign.name', 'campaign.status'],
      from_date: formattedStartDate,
      to_date: formattedEndDate,
    });


    if (campaignsList.length === 0) {
      return [];
    }

    const campaignIds = campaignsList.map(c => {
      const id = c.campaign?.id;
      return id ? id.toString() : null;
    }).filter(Boolean);

    if (campaignIds.length === 0) {
      return [];
    }

    const rows = await customer.report({
      entity: 'campaign',
      attributes: ['campaign.id', 'campaign.name', 'campaign.status', 'segments.date'],
      metrics: [
        'metrics.cost_micros',
        'metrics.clicks',
        'metrics.impressions',
        'metrics.conversions',
        'metrics.conversions_value',
      ],
      constraints: [
        { key: 'campaign.id', op: 'IN', val: campaignIds },
      ],
      from_date: formattedStartDate,
      to_date: formattedEndDate,
      order: [{ field: 'metrics.cost_micros', sort_order: 'DESC' }],
    });


    const campaigns = rows.map((row) => {
      const costMicros = row.metrics?.cost_micros || 0;
      const clicks = Number(row.metrics?.clicks || 0);
      const impressions = Number(row.metrics?.impressions || 0);
      const conversions = Number(row.metrics?.conversions || 0);
      const conversionValue = Number(row.metrics?.conversions_value || 0);

      const spend = costMicros / 1_000_000; // Convert micros to currency
      const revenue = conversionValue; // Revenue = conversion value
      const purchases = conversions; // Purchases = conversions

      const cpc = clicks > 0 ? spend / clicks : 0; // Cost Per Click
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0; // Click-Through Rate
      const cpa = purchases > 0 ? spend / purchases : 0; // Cost Per Acquisition
      const cvr = clicks > 0 ? (purchases / clicks) * 100 : 0; // Conversion Rate
      const roas = spend > 0 ? revenue / spend : 0; // Return On Ad Spend
      const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0; // Cost Per Mille (per 1000 impressions)
      const aov = purchases > 0 ? revenue / purchases : 0; // Average Order Value

      return {
        id: row.campaign?.id?.toString() || '',
        name: row.campaign?.name || '',
        status: mapGoogleStatus(row.campaign?.status),
        spend,
        clicks,
        impressions,
        conversions,
        conversionValue,
        purchases,
        revenue,
        cpc,
        ctr,
        cpa,
        cvr,
        roas,
        cpm,
        aov,
        date: row.segments?.date || '',
      };
    });
    
    return normalizeCampaigns(campaigns, 'google');
  } catch (error) {  
    
    if (error.errors && Array.isArray(error.errors) && error.errors.length === 0) {
   console.error("error", error)
    }
    
    throw error;
  } 
}


function mapGoogleStatus(status) {
  if (!status) return 'UNKNOWN';
  if (status === 'ENABLED') return 'ACTIVE';
  if (status === 'PAUSED') return 'PAUSED';
  if (status === 'REMOVED') return 'REMOVED';
  return 'UNKNOWN';
}

module.exports = {
  getGoogleCampaigns,
};


