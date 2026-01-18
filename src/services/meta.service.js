const { FacebookAdsApi, Campaign, AdsInsights, AdAccount } = require('facebook-nodejs-business-sdk');
const dotenv = require('dotenv');
const { formatDate } = require('../utils/date');
const {
  extractConversions,
  extractConversionValues,
  getAll,
  buildFacebookTimeRange,
} = require('../utils/meta');
const { normalizeCampaigns } = require('../utils/normalizer');

dotenv.config();

async function getMetaCampaigns(startDate, endDate) {
  const requiredEnv = ['META_ACCESS_TOKEN', 'META_ACCOUNT_ID'];
  for (const key of requiredEnv) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  const accessToken = process.env.META_ACCESS_TOKEN;
  const accountId = process.env.META_ACCOUNT_ID;

  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);


  try {
    const api = new FacebookAdsApi(accessToken);

    const adAccount = new AdAccount(accountId, {}, null, api);

    const campaignsCursor = adAccount.getCampaigns(
      [Campaign.Fields.id, Campaign.Fields.name, Campaign.Fields.status],
      {
        time_range: buildFacebookTimeRange({
          since: formattedStartDate,
          until: formattedEndDate,
        }),
      },
      false
    );

    const campaigns = await getAll(campaignsCursor, (campaign) => {
      const data = campaign.exportAllData();
      return {
        id: data[Campaign.Fields.id] || '',
        name: data[Campaign.Fields.name] || '',
        status: data[Campaign.Fields.status] || '',
      };
    });


    if (campaigns.length === 0) {
      return [];
    }

    const campaignIds = campaigns.map(c => c.id).filter(Boolean);

    const insightsCursor = adAccount.getInsights(
      [
        AdsInsights.Fields.campaign_id,
        AdsInsights.Fields.campaign_name,
        AdsInsights.Fields.spend,
        AdsInsights.Fields.clicks,
        AdsInsights.Fields.impressions,
        AdsInsights.Fields.actions,
        AdsInsights.Fields.action_values,
        AdsInsights.Fields.date_start,
        AdsInsights.Fields.date_stop,
      ],
      {
        level: AdsInsights.Level.campaign,
        filtering: [
          {
            field: 'campaign.id',
            operator: 'IN',
            value: campaignIds,
          },
        ],
        time_range: buildFacebookTimeRange({
          since: formattedStartDate,
          until: formattedEndDate,
        }),
      },
      false
    );

    const insights = await getAll(insightsCursor, (insight) => {
      const data = insight.exportAllData();
      return {
        campaignId: data[AdsInsights.Fields.campaign_id] || '',
        campaignName: data[AdsInsights.Fields.campaign_name] || '',
        spend: Number(data[AdsInsights.Fields.spend] || 0),
        clicks: Number(data[AdsInsights.Fields.clicks] || 0),
        impressions: Number(data[AdsInsights.Fields.impressions] || 0),
        conversions: extractConversions(data[AdsInsights.Fields.actions]),
        conversionValue: extractConversionValues(data[AdsInsights.Fields.action_values]),
        dateStart: data[AdsInsights.Fields.date_start] || '',
        dateStop: data[AdsInsights.Fields.date_stop] || '',
      };
    });

    const insightsMap = new Map();
    insights.forEach(insight => {
      const campaignId = insight.campaignId;
      if (!insightsMap.has(campaignId)) {
        insightsMap.set(campaignId, {
          campaignId,
          campaignName: insight.campaignName,
          spend: 0,
          clicks: 0,
          impressions: 0,
          conversions: 0,
          conversionValue: 0,
        });
      }
      const aggregated = insightsMap.get(campaignId);
      aggregated.spend += insight.spend;
      aggregated.clicks += insight.clicks;
      aggregated.impressions += insight.impressions;
      aggregated.conversions += insight.conversions;
      aggregated.conversionValue += insight.conversionValue;
    });

    const campaignsWithData = campaigns.map((campaign) => {
      const perfData = insightsMap.get(campaign.id) || {
        spend: 0,
        clicks: 0,
        impressions: 0,
        conversions: 0,
        conversionValue: 0,
      };

      const spend = perfData.spend || 0;
      const clicks = Number(perfData.clicks || 0);
      const impressions = Number(perfData.impressions || 0);
      const conversions = Number(perfData.conversions || 0);
      const conversionValue = Number(perfData.conversionValue || 0);

      const cpc = clicks > 0 ? spend / clicks : 0;
      const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
      const purchases = conversions; // Assuming purchases are equivalent to conversions
      const revenue = conversionValue; // Assuming revenue is equivalent to conversionValue
      const cpa = purchases > 0 ? spend / purchases : 0; // Cost Per Acquisition
      const cvr = clicks > 0 ? (purchases / clicks) * 100 : 0; // Conversion Rate
      const roas = spend > 0 ? revenue / spend : 0; // Return On Ad Spend
      const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0; // Cost Per Mille (per 1000 impressions)
      const aov = purchases > 0 ? revenue / purchases : 0; // Average Order Value

      const status = 
        campaign.status === 'ACTIVE' ||
        campaign.status === 'IN_PROCESS' ||
        campaign.status === 'PENDING_REVIEW' ||
        campaign.status === 'PREAPPROVED'
          ? 'ACTIVE'
          : 'PAUSED';

      return {
        id: campaign.id,
        name: campaign.name,
        status,
        spend,
        clicks,
        impressions,
        conversions,
        conversionValue,
        cpc,
        ctr,
        purchases,
        cpa,
        cvr,
        revenue,
        roas,
        cpm,
        aov,
        date: formattedStartDate,
      };
    });

    return normalizeCampaigns(campaignsWithData, 'meta');
  } catch (error) {
    console.error('[metrics-v2] Meta API Error Details:', {
      message: error.message,
      stack: error.stack,
      response: error.response || error._response || {},
    });

    throw error;
  }
}
module.exports = {
  getMetaCampaigns,
};

