const perform = async (z, bundle) => {
  const { leadId, tagId } = bundle.inputData;
  const response = await z.request({
    url: `https://app.astreaux.ai/api/tags/leads/${leadId}`,
    method: 'POST',
    body: { tagId },
  });
  return response.json;
};

module.exports = {
  key: 'add_tag_to_lead',
  noun: 'Tag',
  display: {
    label: 'Add Tag to Lead',
    description: 'Add an existing tag to a lead.',
  },
  operation: {
    inputFields: [
      { key: 'leadId', required: true, label: 'Lead', dynamic: 'leads.id.name' },
      { key: 'tagId', required: true, label: 'Tag', dynamic: 'tags.id.name' },
    ],
    perform,
    sample: { success: true },
  },
};


