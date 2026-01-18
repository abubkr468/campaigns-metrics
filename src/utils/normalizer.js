
function normalizeCampaign(data, source = 'unknown') {
  return {
    id: String(data.id || ''),
    name: String(data.name || ''),
    status: String(data.status || 'UNKNOWN').toUpperCase(),
    source: source,
    date: data.date || '',
    
    // Core metrics (always present)
    spend: Number(data.spend || 0),
    clicks: Number(data.clicks || 0),
    impressions: Number(data.impressions || 0),
    conversions: Number(data.conversions || 0),
    conversionValue: Number(data.conversionValue || 0),
    purchases: Number(data.purchases || data.conversions || 0),
    revenue: Number(data.revenue || data.conversionValue || 0),
    
    // Calculated metrics
    cpc: Number(data.cpc || (data.clicks > 0 && data.spend ? data.spend / data.clicks : 0)),
    ctr: Number(data.ctr || (data.impressions > 0 && data.clicks ? (data.clicks / data.impressions) * 100 : 0)),
    cpa: Number(data.cpa || (data.purchases > 0 && data.spend ? data.spend / data.purchases : 0)),
    cvr: Number(data.cvr || (data.clicks > 0 && data.purchases ? (data.purchases / data.clicks) * 100 : 0)),
    roas: Number(data.roas || (data.spend > 0 && data.revenue ? data.revenue / data.spend : 0)),
    mer: Number(data.mer || (data.spend > 0 ? (data.revenue || data.conversionValue || 0) / data.spend : 0)),
    cpm: Number(data.cpm || (data.impressions > 0 && data.spend ? (data.spend / data.impressions) * 1000 : 0)),
    aov: Number(data.aov || (data.purchases > 0 && data.revenue ? data.revenue / data.purchases : 0)),
    
    // Shopify-specific metrics
    quantity: Number(data.quantity || 0),
    orders: Number(data.orders || 0),
    aov: Number(data.aov || 0),
    unitsPerOrder: Number(data.unitsPerOrder || 0),
    
    // Pool-specific metrics (Shopify)
    netPoolSales: Number(data.netPoolSales || 0),
    poolPurchases: Number(data.poolPurchases || 0),
    poolMer: Number(data.poolMer || 0),
    costPerPoolPurchase: Number(data.costPerPoolPurchase || 0),
  };
}


function normalizeCampaigns(campaigns, source = 'unknown') {
  if (!Array.isArray(campaigns)) {
    return [];
  }
  
  return campaigns.map(campaign => normalizeCampaign(campaign, source));
}

module.exports = {
  normalizeCampaign,
  normalizeCampaigns,
};

