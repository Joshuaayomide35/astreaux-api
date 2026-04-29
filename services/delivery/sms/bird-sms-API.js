const axios = require('axios');
const {
  BIRD_BASE_URL,
  BIRD_API_KEY,
  BIRD_WORKSPACE_ID,
  API_URL,
  BIRD_ORGANIZATION_ID,
  BIRD_WEBHOOK_SECRET_KEY,
} = require('../../../config/constants');

const sendMessage = async (workspaceId, channelId, contacts, text) => {
  try {
    const response = await axios.post(
      `${BIRD_BASE_URL}/workspaces/${workspaceId}/channels/${channelId}/messages`,
      {
        receiver: {
          contacts,
        },
        text,
      },
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error('Error sending sms:', error);
    return [];
  }
};

const getMessages = async (workspaceId, channelId) => {
  try {
    const response = await axios.get(
      `${BIRD_BASE_URL}/workspaces/${workspaceId}/channels/${channelId}/messages`,
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error('Error getting sms:', error);
    return [];
  }
};

const createOrganization = async (slug, name, countryCode) => {
  try {
    const response = await axios.post(
      `${BIRD_BASE_URL}/organizations`,
      {
        slug,
        name,
        countryCode,
      },
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error('Error creating organization:', error);
    return null;
  }
};

const getOrganizationById = async (organizationId) => {
  try {
    const response = await axios.get(
      `${BIRD_BASE_URL}/organizations/${organizationId}`,
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error('Error getting organization:', error);
    return null;
  }
};

const createWorkspace = async (organizationId, name, region) => {
  try {
    const response = await axios.post(
      `${BIRD_BASE_URL}/organizations/${organizationId}/workspaces`,
      {
        name,
        description: name,
        dataPolicy: {
          group: region.group,
          regions: [
            {
              region: region.region,
              priority: 0,
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error creating workspace:', error.response.data);
    return null;
  }
};

const getWorkspaceByOrganizationIdAndWorkspaceId = async (
  organizationId,
  workspaceId
) => {
  try {
    const response = await axios.get(
      `${BIRD_BASE_URL}/organizations/${organizationId}/workspaces/${workspaceId}`,
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error('Error getting workspace:', error);
    return null;
  }
};

const getWorkspacesByOrganizationId = async (organizationId) => {
  try {
    const response = await axios.get(
      `${BIRD_BASE_URL}/organizations/${organizationId}/workspaces`,
      {
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
        },
      }
    );
    console.log(response);
    if (response.status !== 200) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.data;
  } catch (error) {
    console.error('Error getting workspaces:', error);
    return null;
  }
};
const getAvailableNumbers = async (workspaceId, countryCode, limit = 15) => {
  try {
    const response = await fetch(
      `${BIRD_BASE_URL}/workspaces/${workspaceId}/numbers-available?country=${countryCode}&limit=${limit}&sms=both`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
        },
      }
    );
    if (!response.ok) {
      console.error(`HTTP error! status: ${response.status}`);
      return [];
    }

    const data = (await response.json()).results.map((res) => {
      return {
        number: res.number,
        countryCode: res.country,
        price:
          res.monthlyRecurringPrice.amount *
          10 ** res.monthlyRecurringPrice.exponent,
      };
    });
    return data;
  } catch (error) {
    console.error('Error getting workspaces:', error);
    return null;
  }
};
const buyNumber = async (workspaceId, country, number) => {
  try {
    const response = await fetch(
      `${BIRD_BASE_URL}/workspaces/${workspaceId}/numbers`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          numbers: [
            {
              number,
              country,
            },
          ],
        }),
      }
    );
    if (!response.ok) {
      console.error(`HTTP error! status: ${response.status}`);
      return [];
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error getting workspaces:', error);
    return null;
  }
};
const getRegionGroups = async () => {
  try {
    const response = await fetch(`${BIRD_BASE_URL}/region-groups`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${BIRD_API_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.data}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    return null;
  }
};
const getAllWorkspaceNumbers = async () => {
  try {
    const response = await fetch(
      `${BIRD_BASE_URL}/workspaces/${BIRD_WORKSPACE_ID}/numbers`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${BIRD_API_KEY}`,
        },
      }
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.data}`);
    }

    const data = await response.json();
    return { numbers: data.results };
  } catch (error) {
    console.error('Error getting region groups:', error);
    return null;
  }
};
const getExistWebhooks = async () => {
  const response = await fetch(
    `${BIRD_BASE_URL}/organizations/${BIRD_ORGANIZATION_ID}/workspaces/${BIRD_WORKSPACE_ID}/webhook-subscriptions`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${BIRD_API_KEY}`,
      },
    }
  );
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.data}`);
  }

  const data = await response.json();
  return data.results;
};
const createWebhookSubscriptionRequest = async () => {
  const existsSubscriptions = await getExistWebhooks();
  if (
    existsSubscriptions.find(
      (es) =>
        es.event === 'sms.inbound' && es.url === `${API_URL}/webhooks/bird`
    )
  ) {
    return null;
  }
  const response = await fetch(
    `${BIRD_BASE_URL}/organizations/${BIRD_ORGANIZATION_ID}/workspaces/${BIRD_WORKSPACE_ID}/webhook-subscriptions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${BIRD_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        service: 'channels',
        event: 'sms.inbound',
        url: `${API_URL}/webhooks/bird`,
        signingKey: BIRD_WEBHOOK_SECRET_KEY,
      }),
    }
  );
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.data}`);
  }

  const data = await response.json();
  return data;
};
module.exports = {
  sendMessage,
  getMessages,
  createOrganization,
  getOrganizationById,
  createWorkspace,
  getWorkspaceByOrganizationIdAndWorkspaceId,
  getWorkspacesByOrganizationId,
  getAvailableNumbers,
  getRegionGroups,
  buyNumber,
  getAllWorkspaceNumbers,
  createWebhookSubscriptionRequest,
};
