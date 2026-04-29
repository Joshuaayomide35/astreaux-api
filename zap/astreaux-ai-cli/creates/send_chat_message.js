const perform = async (z, bundle) => {
  const { chatId, message } = bundle.inputData;
  const response = await z.request({
    url: `https://app.astreaux.ai/api/chats/${chatId}/messages`,
    method: 'POST',
    body: { message },
  });
  return response.json;
};

module.exports = {
  key: 'send_chat_message',
  noun: 'Message',
  display: {
    label: 'Send Chat Message',
    description: 'Send a message to a chat in a campaign.',
  },
  operation: {
    inputFields: [
      {
        key: 'campaignId',
        required: true,
        label: 'Campaign',
        dynamic: 'campaigns.id.name',
        helpText: 'Select the campaign to get chats from',
      },
      {
        key: 'chatId',
        required: true,
        label: 'Chat',
        dynamic: 'chats_by_campaign.id.label',
        helpText: 'Select the chat to send a message to',
      },
      {
        key: 'message',
        required: true,
        label: 'Message',
        helpText: 'The message to send',
      },
    ],
    perform,
    sample: { id: 'msg_123', message: 'Hello' },
  },
};


