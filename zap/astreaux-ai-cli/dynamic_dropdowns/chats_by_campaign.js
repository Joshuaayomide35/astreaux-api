/**
 * Dynamic dropdown for chats filtered by campaign ID
 * Fetches chats using /api/chats/campaign/:campaignId endpoint
 * 
 * This dropdown receives campaignId from bundle.inputData when used
 * as a dependent field in send_chat_message action
 */
const perform = async (z, bundle) => {
  // Get campaignId from inputData (will be populated when used as dependent field)
  const campaignId = bundle.inputData?.campaignId;
  
  if (!campaignId) {
    return [];
  }
  
  try {
    const response = await z.request({
      url: `https://app.astreaux.ai/api/chats/campaign/${campaignId}`,
      method: 'GET',
    });
    
    // API returns { chats: [...], campaign: {...} }
    const data = response.json || {};
    const chats = data.chats || [];
    
    // Map chats to dropdown format
    // Chat objects include Lead information, so we can create a more user-friendly label
    return chats.map((chat) => {
      const lead = chat.Lead || chat.lead || {};
      const leadName = lead.name || lead.firstname || '';
      const leadEmail = lead.email || '';
      const platform = chat.platform || '';
      
      // Create a user-friendly label using lead name/email and platform
      let label = chat.id; // Default to chat ID
      if (leadName || leadEmail) {
        const identifier = leadName || leadEmail;
        label = platform ? `${identifier} (${platform})` : identifier;
      } else if (platform) {
        label = `${chat.id} (${platform})`;
      }
      
      return {
        id: chat.id,
        label: label,
      };
    });
  } catch (error) {
    // Return empty array on error to prevent breaking the form
    return [];
  }
};

module.exports = {
  key: 'chats_by_campaign',
  noun: 'Chat',
  display: {
    label: 'Chats by Campaign',
    description: 'List of chats for a specific campaign',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'chat_123', label: 'chat_123' },
  },
};

