const perform = async (z, bundle) => {
  const { campaignId, status } = bundle.inputData;
  
  // Map Zapier status values (NEW, ACTIVE, PAUSED, ENDED) to API values (new, active, stop, close)
  const statusMap = {
    'NEW': 'new',
    'ACTIVE': 'active',
    'PAUSED': 'stop',
    'ENDED': 'close',
  };
  
  const apiStatus = statusMap[status.toUpperCase()] || status.toLowerCase();
  
  try {
    // Status goes in the URL path, not the body
    const response = await z.request({
      url: `https://app.astreaux.ai/api/campaigns/${campaignId}/${apiStatus}`,
      method: 'POST',
    });
    
    // API returns true/false, but Zapier expects an object
    const result = response.json;
    if (typeof result === 'boolean') {
      return {
        id: campaignId,
        status: status,
        success: result,
      };
    }
    
    // If API returns an object, return it as-is
    return result || { id: campaignId, status: status, success: true };
  } catch (error) {
    // Handle 400 errors with "Invalid data!" message
    // Zapier's ResponseError has status and content properties
    const statusCode = error.status || (error.response && error.response.status);
    
    if (statusCode === 400) {
      // Parse error content - it may be a JSON string like "\"Invalid data!\""
      let errorContent = error.content || (error.response && error.response.content) || error.message;
      
      // Try to parse JSON string if it's double-quoted
      if (typeof errorContent === 'string') {
        try {
          // Remove surrounding quotes if present and parse
          if (errorContent.startsWith('"') && errorContent.endsWith('"')) {
            errorContent = JSON.parse(errorContent);
          }
        } catch (e) {
          // If parsing fails, use the original string
        }
      }
      
      // Build user-friendly error message
      let userMessage;
      const errorStr = typeof errorContent === 'string' ? errorContent : String(errorContent);
      
      if (errorStr.includes('Invalid data') || errorStr.includes('Invalid data!')) {
        userMessage = 'Unable to change campaign status. The campaign may already be closed (closed campaigns cannot be modified), the campaign may not exist, or you may not have permission to modify it.';
      } else if (errorStr.includes('Invalid status')) {
        userMessage = 'Unable to change campaign status. The status value is invalid. Please use one of: NEW, ACTIVE, PAUSED, or ENDED.';
      } else {
        // Strip quotes and format
        const cleanError = errorStr.replace(/^["']|["']$/g, '');
        userMessage = `Unable to change campaign status: ${cleanError}`;
      }
      
      // Throw custom error with clear message
      throw new z.errors.Error(userMessage, 'INVALID_STATUS_CHANGE', 400);
    }
    
    // Re-throw other errors
    throw error;
  }
};

module.exports = {
  key: 'change_campaign_status',
  noun: 'Campaign',
  display: {
    label: 'Change Campaign Status',
    description: 'Change the status of a campaign (NEW, ACTIVE, PAUSED, ENDED).',
  },
  operation: {
    inputFields: [
      { key: 'campaignId', required: true, label: 'Campaign', dynamic: 'campaigns.id.name' },
      {
        key: 'status',
        required: true,
        label: 'Status',
        choices: ['NEW', 'ACTIVE', 'PAUSED', 'ENDED'],
      },
    ],
    perform,
    sample: { id: 'cmp_123', status: 'ACTIVE' },
  },
};
