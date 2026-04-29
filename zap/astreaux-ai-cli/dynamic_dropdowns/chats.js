const perform = async (z, bundle) => {
  const response = await z.request({
    url: 'https://app.astreaux.ai/api/chats/me',
    method: 'GET',
  });
  const items = response.json || [];
  return items.map((chat) => ({
    id: chat.id,
    label: `Chat ${chat.id}`,
  }));
};

module.exports = {
  key: 'chats',
  noun: 'Chat',
  display: {
    label: 'Chats',
    description: 'List of available chats',
    hidden: true,
  },
  operation: {
    perform,
    canPaginate: false,
    type: 'polling',
    sample: { id: 'chat_123', label: 'Chat chat_123' },
  },
};
