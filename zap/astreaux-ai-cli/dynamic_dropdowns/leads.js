const perform = async (z, bundle) => {
  const response = await z.request({
    url: 'https://app.astreaux.ai/api/leads',
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((lead) => ({
    id: lead.id,
    label: lead.name || lead.email || `Lead ${lead.id}`,
  }));
};

module.exports = {
  key: 'leads',
  noun: 'Lead',
  display: {
    label: 'Leads',
    description: 'List of available leads',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'lead_123', label: 'Lead lead_123' },
  },
};
