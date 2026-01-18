const { formatDate } = require('./date');


function extractConversions(actions) {
  if (!actions || !Array.isArray(actions)) return 0;
  
  const purchaseActions = actions.filter(
    action => 
      action.action_type === 'purchase' ||
      action.action_type === 'omni_purchase' ||
      action.action_type === 'offsite_conversion.fb_pixel_purchase'
  );
  
  return purchaseActions.reduce((sum, action) => sum + (Number(action.value) || 0), 0);
}


function extractConversionValues(actionValues) {
  if (!actionValues || !Array.isArray(actionValues)) return 0;
  
  const purchaseValues = actionValues.filter(
    value => 
      value.action_type === 'purchase' ||
      value.action_type === 'omni_purchase' ||
      value.action_type === 'offsite_conversion.fb_pixel_purchase'
  );
  
  return purchaseValues.reduce((sum, value) => sum + (Number(value.value) || 0), 0);
}


async function getAll(cursor, mapper) {
  const resolvedCursor = await Promise.resolve(cursor);
  const data = Array.from(resolvedCursor).map(mapper).filter(Boolean);
  
  while (resolvedCursor.hasNext()) {
    const nextPage = await resolvedCursor.next();
    for (const item of nextPage) {
      const value = mapper(item);
      if (value) data.push(value);
    }
  }
  
  return data;
}


function buildFacebookTimeRange(timeRange) {
  return {
    since: formatDate(timeRange.since),
    until: formatDate(timeRange.until),
  };
}

module.exports = {
  extractConversions,
  extractConversionValues,
  getAll,
  buildFacebookTimeRange,
};

