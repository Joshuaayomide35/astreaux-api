const perform = async (z, bundle) => {
  const response = await z.request({
    url: 'https://app.astreaux.ai/api/tags',
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((tag) => ({
    id: tag.id,
    label: tag.name,
  }));
};

module.exports = {
  key: 'tags',
  noun: 'Tag',
  display: {
    label: 'Tags',
    description: 'List of available tags',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'tag_123', label: 'Hot Lead' },
  },
};
