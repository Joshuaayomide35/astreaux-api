const perform = async (z, bundle) => {
  const response = await z.request({
    url: 'https://app.astreaux.ai/api/agents',
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((agent) => ({
    id: agent.id,
    label: agent.name || agent.id,
  }));
};

module.exports = {
  key: 'agents',
  noun: 'Agent',
  display: {
    label: 'Agents',
    description: 'List of available agents',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'agent_123', label: 'Agent Name' },
  },
};


