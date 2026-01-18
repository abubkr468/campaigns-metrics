require('@shopify/shopify-api/adapters/node');
const { shopifyApi, ApiVersion, Session } = require('@shopify/shopify-api');
const dotenv = require('dotenv');
const { formatDate } = require('../utils/date');
const {
  GET_PRODUCTS_QUERY,
  GET_ORDERS_QUERY,
  decodeGlobalId,
  isPoolProduct,
} = require('../utils/shopify');
const { normalizeCampaigns } = require('../utils/normalizer');

dotenv.config();

async function getShopifyOrders(startDate, endDate) {
  if (!process.env.SHOPIFY_STORE_DOMAIN) {
    throw new Error('SHOPIFY_STORE_DOMAIN is required');
  }
  if (!process.env.SHOPIFY_ACCESS_TOKEN) {
    throw new Error('SHOPIFY_ACCESS_TOKEN is required');
  }

  const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;
  const accessToken = process.env.SHOPIFY_ACCESS_TOKEN;

  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);

  console.log('[metrics-v2] Making Shopify API request (Orders):', {
    store_domain: storeDomain,
    from_date: formattedStartDate,
    to_date: formattedEndDate,
  });

  try {
    const normalizedShop = storeDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');
    
    const shopify = shopifyApi({
      apiKey: process.env.SHOPIFY_API_KEY || 'dummy',
      apiSecretKey: process.env.SHOPIFY_API_SECRET_KEY || 'dummy',
      scopes: ['read_orders', 'read_products'],
      hostName: process.env.HOST_NAME || 'localhost',
      hostScheme: 'https',
      apiVersion: ApiVersion.October24,
      isEmbeddedApp: false,
    });

    const session = new Session({
      id: normalizedShop,
      shop: normalizedShop,
      state: '',
      accessToken: accessToken,
      isOnline: false,
    });

    const client = new shopify.clients.Graphql({ session });

    const allOrders = [];
    let hasNextPage = true;
    let cursor = null;
    let pageCount = 0;
    const maxPages = 10;

    while (hasNextPage && pageCount < maxPages) {
      const variables = {
        limit: 50,
        query: [
          'closed:true',
          `created_at:>${formattedStartDate}`,
          `created_at:<${formattedEndDate}`,
        ].join(' '),
        after: cursor,
      };

      const response = await client.request(GET_ORDERS_QUERY, {
        variables,
      });

      const ordersData = response.data.orders;
      const orders = ordersData.edges.map(edge => edge.node);
      allOrders.push(...orders);

      hasNextPage = ordersData.pageInfo.hasNextPage;
      cursor = ordersData.pageInfo.endCursor;
      pageCount++;
    }

    console.log('[metrics-v2] Found orders:', allOrders.length);

    const productsMap = new Map();
    let totalSpend = 0;

    allOrders.forEach(order => {
      if (!order.lineItems || !order.lineItems.nodes) return;

      order.lineItems.nodes.forEach(lineItem => {
        const product = lineItem.product;
        if (!product || !product.id) return;

        const productId = decodeGlobalId(product.id);
        const productTitle = product.title || lineItem.name || 'Unknown Product';
        const quantity = Number(lineItem.quantity || 0);
        const unitPrice = parseFloat(lineItem.originalUnitPriceSet?.shopMoney?.amount || '0');
        const revenue = unitPrice * quantity;
        const isPool = isPoolProduct({ title: productTitle, productType: '', tags: [] });

        if (!productsMap.has(productId)) {
          productsMap.set(productId, {
            id: productId,
            name: productTitle,
            revenue: 0,
            poolRevenue: 0,
            quantity: 0,
            poolQuantity: 0,
            orders: new Set(),
            poolOrders: new Set(),
            isPool: isPool,
          });
        }

        const productData = productsMap.get(productId);
        productData.revenue += revenue;
        productData.quantity += quantity;
        productData.orders.add(order.id);
        
        if (isPool) {
          productData.poolRevenue += revenue;
          productData.poolQuantity += quantity;
          productData.poolOrders.add(order.id);
        }
      });
    });

    const campaigns = Array.from(productsMap.values()).map(product => {
      const ordersCount = product.orders.size;
      const poolOrdersCount = product.poolOrders.size;
      const revenue = Number(product.revenue.toFixed(2));
      const netPoolSales = Number((product.poolRevenue || 0).toFixed(2));
      const quantity = product.quantity;
      const poolPurchases = poolOrdersCount;
      const aov = ordersCount > 0 ? revenue / ordersCount : 0;
      const unitsPerOrder = ordersCount > 0 ? quantity / ordersCount : 0;
      
      const spend = 0;
      const mer = spend > 0 ? revenue / spend : 0;
      const poolMer = spend > 0 ? netPoolSales / spend : 0;
      const costPerPoolPurchase = poolPurchases > 0 ? spend / poolPurchases : 0;

      return {
        id: product.id,
        name: product.name,
        status: 'ACTIVE',
        date: formattedStartDate,
        revenue: revenue,
        netSales: revenue,
        netPoolSales: netPoolSales,
        quantity: quantity,
        orders: ordersCount,
        poolPurchases: poolPurchases,
        aov: Number(aov.toFixed(2)),
        unitsPerOrder: Number(unitsPerOrder.toFixed(2)),
        spend: spend,
        clicks: 0,
        impressions: 0,
        conversions: ordersCount,
        conversionValue: revenue,
        purchases: ordersCount,
        cpa: 0,
        cvr: 0,
        ctr: 0,
        cpc: 0,
        roas: 0,
        mer: Number(mer.toFixed(4)),
        poolMer: Number(poolMer.toFixed(4)),
        costPerPoolPurchase: Number(costPerPoolPurchase.toFixed(2)),
      };
    });

    return normalizeCampaigns(campaigns, 'shopify');
  } catch (error) {
    console.error('[metrics-v2] Shopify API Error:', {
      message: error.message,
      stack: error.stack,
    });
    throw error;
  }
}

async function getShopifyCampaigns(startDate, endDate) {
  if (!process.env.SHOPIFY_STORE_DOMAIN) {
    throw new Error('SHOPIFY_STORE_DOMAIN is required');
  }
  if (!process.env.SHOPIFY_ACCESS_TOKEN) {
    throw new Error('SHOPIFY_ACCESS_TOKEN is required');
  }

  const storeDomain = process.env.SHOPIFY_STORE_DOMAIN;
  const accessToken = process.env.SHOPIFY_ACCESS_TOKEN;

  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);

  console.log('[metrics-v2] Making Shopify API request:', {
    store_domain: storeDomain,
    from_date: formattedStartDate,
    to_date: formattedEndDate,
  });

  try {
    const normalizedShop = storeDomain.replace(/^https?:\/\//, '').replace(/\/$/, '');
    
    const shopify = shopifyApi({
      apiKey: process.env.SHOPIFY_API_KEY || 'dummy',
      apiSecretKey: process.env.SHOPIFY_API_SECRET_KEY || 'dummy',
      scopes: ['read_orders', 'read_products'],
      hostName: process.env.HOST_NAME || 'localhost',
      hostScheme: 'https',
      apiVersion: ApiVersion.October24,
      isEmbeddedApp: false,
    });

    const session = new Session({
      id: normalizedShop,
      shop: normalizedShop,
      state: '',
      accessToken: accessToken,
      isOnline: false,
    });

    const client = new shopify.clients.Graphql({ session });

    const allProducts = [];
    let hasNextPage = true;
    let cursor = null;
    let pageCount = 0;
    const maxPages = 10; // Limit to prevent infinite loops

    while (hasNextPage && pageCount < maxPages) {
      const variables = {
        limit: 50,
        after: cursor,
      };

      const response = await client.request(GET_PRODUCTS_QUERY, {
        variables,
      });

      const productsData = response.data.products;
      const products = productsData.edges.map(edge => edge.node);
      allProducts.push(...products);

      hasNextPage = productsData.pageInfo.hasNextPage;
      cursor = productsData.pageInfo.endCursor;
      pageCount++;
    }

    const allOrders = [];
    hasNextPage = true;
    cursor = null;
    pageCount = 0;

    while (hasNextPage && pageCount < maxPages) {
      const variables = {
        limit: 50,
        query: [
          'closed:true',
          `created_at:>${formattedStartDate}`,
          `created_at:<${formattedEndDate}`,
        ].join(' '),
        after: cursor,
      };

      const response = await client.request(GET_ORDERS_QUERY, {
        variables,
      });

      const ordersData = response.data.orders;
      const orders = ordersData.edges.map(edge => edge.node);
      allOrders.push(...orders);

      hasNextPage = ordersData.pageInfo.hasNextPage;
      cursor = ordersData.pageInfo.endCursor;
      pageCount++;
    }

    const salesMap = new Map();
    const productInfoMap = new Map();

    allProducts.forEach(product => {
      const productId = decodeGlobalId(product.id);
      productInfoMap.set(productId, {
        title: product.title || 'Unknown Product',
        status: product.status,
        productType: product.productType || '',
        tags: product.tags || [],
      });
    });

    allOrders.forEach(order => {
      if (!order.lineItems || !order.lineItems.nodes) return;

      order.lineItems.nodes.forEach(lineItem => {
        const product = lineItem.product;
        if (!product || !product.id) return;

        const productId = decodeGlobalId(product.id);
        const quantity = Number(lineItem.quantity || 0);
        const unitPrice = parseFloat(lineItem.originalUnitPriceSet?.shopMoney?.amount || '0');
        const revenue = unitPrice * quantity;
        
        const productInfo = productInfoMap.get(productId) || { title: product.title || '', productType: '', tags: [] };
        const isPool = isPoolProduct(productInfo);

        if (!salesMap.has(productId)) {
          salesMap.set(productId, {
            revenue: 0,
            poolRevenue: 0,
            quantity: 0,
            poolQuantity: 0,
            orders: new Set(),
            poolOrders: new Set(),
          });
        }

        const salesData = salesMap.get(productId);
        salesData.revenue += revenue;
        salesData.quantity += quantity;
        salesData.orders.add(order.id);
        
        if (isPool) {
          salesData.poolRevenue += revenue;
          salesData.poolQuantity += quantity;
          salesData.poolOrders.add(order.id);
        }
      });
    });

    const campaigns = allProducts.map(product => {
      const productId = decodeGlobalId(product.id);
      const salesData = salesMap.get(productId) || {
        revenue: 0,
        poolRevenue: 0,
        quantity: 0,
        poolQuantity: 0,
        orders: new Set(),
        poolOrders: new Set(),
      };

      const ordersCount = salesData.orders.size;
      const poolOrdersCount = salesData.poolOrders.size;
      const revenue = Number(salesData.revenue.toFixed(2));
      const netPoolSales = Number((salesData.poolRevenue || 0).toFixed(2));
      const quantity = salesData.quantity;
      const poolPurchases = poolOrdersCount;
      const aov = ordersCount > 0 ? revenue / ordersCount : 0;
      const unitsPerOrder = ordersCount > 0 ? quantity / ordersCount : 0;

      const status = product.status === 'ACTIVE' ? 'ACTIVE' : 'PAUSED';
      
      const spend = 0;
      const mer = spend > 0 ? revenue / spend : 0;
      const poolMer = spend > 0 ? netPoolSales / spend : 0;
      const costPerPoolPurchase = poolPurchases > 0 ? spend / poolPurchases : 0;

      return {
        id: productId,
        name: product.title || 'Unknown Product',
        status: status,
        date: formattedStartDate,
        revenue: revenue,
        netSales: revenue,
        netPoolSales: netPoolSales,
        quantity: quantity,
        orders: ordersCount,
        poolPurchases: poolPurchases,
        aov: Number(aov.toFixed(2)),
        unitsPerOrder: Number(unitsPerOrder.toFixed(2)),
        spend: spend,
        clicks: 0,
        impressions: 0,
        conversions: ordersCount,
        conversionValue: revenue,
        purchases: ordersCount,
        cpa: 0,
        cvr: 0,
        ctr: 0,
        cpc: 0,
        roas: 0,
        mer: Number(mer.toFixed(4)),
        poolMer: Number(poolMer.toFixed(4)),
        costPerPoolPurchase: Number(costPerPoolPurchase.toFixed(2)),
      };
    });

    
    campaigns.sort((a, b) => b.revenue - a.revenue);

    return normalizeCampaigns(campaigns, 'shopify');
  } catch (error) {
    console.error('[metrics-v2] Shopify API Error:', {
      message: error.message,
      stack: error.stack,
    });
    throw error;
  }
}

module.exports = {
  getShopifyCampaigns,
  getShopifyOrders,
};

