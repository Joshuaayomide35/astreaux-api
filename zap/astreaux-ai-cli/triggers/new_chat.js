const isValidDate = (v) => {
  if (!v || typeof v !== 'string') return false;
  // Accept YYYY-MM-DD or full ISO 8601
  return /^\d{4}-\d{2}-\d{2}$/.test(v) || !isNaN(Date.parse(v));
};

const perform = async (z, bundle) => {
  const params = {};
  const { campaignId, startDate, endDate } = bundle.inputData || {};

  if (campaignId) params.campaignId = campaignId;
  if (isValidDate(startDate) && isValidDate(endDate)) {
    params.startDate = startDate;
    params.endDate = endDate;
  }

  const response = await z.request({
    url: 'https://app.astreaux.ai/api/chats/me',
    method: 'GET',
    params,
  });

  const items = response.json || [];
  // Zapier requires an id field
  return items.map((c) => ({ id: c.id || c.chatId || c._id, ...c }));
};

module.exports = {
  key: 'new_chat',
  noun: 'Chat',
  display: {
    label: 'New Chat',
    description: 'Triggers when a new chat appears for the authenticated user.',
  },
  operation: {
    type: 'polling',
    inputFields: [
      { key: 'campaignId', required: false, label: 'Campaign', dynamic: 'campaigns.id.name' },
      {
        key: 'startDate',
        required: false,
        label: 'Start Date',
        helpText: 'Optional. YYYY-MM-DD or ISO 8601 (e.g., 2025-10-28 or 2025-10-28T00:00:00Z). Include only if also providing End Date.',
      },
      {
        key: 'endDate',
        required: false,
        label: 'End Date',
        helpText: 'Optional. YYYY-MM-DD or ISO 8601. Include only if Start Date is set.',
      },
    ],
    perform,
    sample: { id: 'chat_123' },
  },
};


