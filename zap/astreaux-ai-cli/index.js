const authentication = require('./authentication');
// Only require files that actually exist
const createLeadCreate = require('./creates/create_lead.js');
const newChatTrigger = require('./triggers/new_chat.js');
const addTagToLeadCreate = require('./creates/add_tag_to_lead.js');
const newLeadTrigger = require('./triggers/new_lead.js');
const changeCampaignStatusCreate = require('./creates/change_campaign_status.js');
const sendChatMessageCreate = require('./creates/send_chat_message.js');
const agentsDropdown = require('./dynamic_dropdowns/agents.js');
const campaignsDropdown = require('./dynamic_dropdowns/campaigns.js');
const plansDropdown = require('./dynamic_dropdowns/plans.js');
const chatsDropdown = require('./dynamic_dropdowns/chats.js');
const chatsByCampaignDropdown = require('./dynamic_dropdowns/chats_by_campaign.js');
const leadsDropdown = require('./dynamic_dropdowns/leads.js');
const tagsDropdown = require('./dynamic_dropdowns/tags.js');

module.exports = {
  version: require('./package.json').version,
  platformVersion: require('zapier-platform-core').version,
  authentication: authentication,
  // remove unsupported global flags; set per-operation instead
  beforeRequest: [
    (request, z, bundle) => {
      if (bundle.authData && (bundle.authData.accessToken || bundle.authData.sessionKey)) {
        request.headers = request.headers || {};
        let token = bundle.authData.accessToken || bundle.authData.sessionKey;
        // Backend returns accessToken prefixed with "JWT ", and expects Authorization to be "JWT <token>"
        if (!token.startsWith('JWT ')) {
          token = `JWT ${token}`;
        }
        request.headers.Authorization = token;
      }
      return request;
    },
  ],
  creates: {
    [createLeadCreate.key]: createLeadCreate,
    [addTagToLeadCreate.key]: addTagToLeadCreate,
    [changeCampaignStatusCreate.key]: changeCampaignStatusCreate,
    [sendChatMessageCreate.key]: sendChatMessageCreate,
  },
  searches: {
    // No search files currently exist
  },
  triggers: {
    [newChatTrigger.key]: newChatTrigger,
    [newLeadTrigger.key]: newLeadTrigger,
    // hidden dynamic dropdown triggers
    agents: agentsDropdown,
    campaigns: campaignsDropdown,
    plans: plansDropdown,
    chats: chatsDropdown,
    chats_by_campaign: chatsByCampaignDropdown,
    leads: leadsDropdown,
    tags: tagsDropdown,
  },
};
