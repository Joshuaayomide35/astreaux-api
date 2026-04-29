const perform = async (z, bundle) => {
  const response = await z.request({
    url: 'https://app.astreaux.ai/api/plans',
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((plan) => ({
    id: plan.id,
    label: plan.name || plan.id,
  }));
};

module.exports = {
  key: 'plans',
  noun: 'Plan',
  display: {
    label: 'Plans',
    description: 'List of available plans',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'plan_123', label: 'Plan Name' },
  },
};


