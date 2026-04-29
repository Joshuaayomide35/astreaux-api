const perform = async (z, bundle) => {
  const { customerId } = bundle.inputData;
  const response = await z.request({
    url: `https://app.astreaux.ai/api/leads/${customerId}`,
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((l) => ({ id: l.id, ...l }));
};

module.exports = {
  key: 'new_lead',
  noun: 'Lead',
  display: {
    label: 'New Lead',
    description: 'Triggers when a new lead appears for a user.',
  },
  operation: {
    type: 'polling',
    inputFields: [{ key: 'customerId', required: true, label: 'User ID (Customer ID)' }],
    perform,
    sample: { id: 'lead_123', name: 'Jane Doe' },
  },
};


