const GET_PRODUCTS_QUERY = `
  query getProducts($limit: Int!, $after: String) {
    products(first: $limit, after: $after) {
      edges {
        node {
          id
          title
          status
          productType
          tags
          createdAt
          updatedAt
          totalInventory
          variants(first: 250) {
            nodes {
              id
              title
              price
              inventoryQuantity
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

const GET_ORDERS_QUERY = `
  query getOrders($limit: Int!, $query: String!, $after: String) {
    orders(first: $limit, after: $after, query: $query) {
      edges {
        node {
          id
          createdAt
          lineItems(first: 250) {
            nodes {
              id
              name
              quantity
              originalUnitPriceSet {
                shopMoney {
                  amount
                }
              }
              product {
                id
                title
              }
            }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

function decodeGlobalId(globalId) {
  if (!globalId) return '';
  try {
    const decoded = Buffer.from(globalId.split('/').pop(), 'base64').toString('utf-8');
    return decoded.split('/').pop() || globalId;
  } catch {
    const match = globalId.match(/\/(\d+)$/);
    return match ? match[1] : globalId;
  }
}


function isPoolProduct(product) {
  if (!product) return false;
  
  const title = (product.title || '').toLowerCase();
  const productType = (product.productType || '').toLowerCase();
  const tags = Array.isArray(product.tags) 
    ? product.tags.map(tag => tag.toLowerCase())
    : [];
  
  return (
    title.includes('pool') ||
    productType.includes('pool') ||
    tags.some(tag => tag.includes('pool'))
  );
}

module.exports = {
  GET_PRODUCTS_QUERY,
  GET_ORDERS_QUERY,
  decodeGlobalId,
  isPoolProduct,
};

