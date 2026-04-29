const perform = async (z, bundle) => {
  const response = await z.request({
    url: 'https://app.astreaux.ai/api/campaigns/me',
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((campaign) => ({
    id: campaign.id,
    name: campaign.name,
  }));
};

module.exports = {
  key: 'campaigns',
  noun: 'Campaign',
  display: {
    label: 'Campaigns',
    description: 'List of available campaigns',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'cmp_123', label: 'My Campaign' },
  },
};
