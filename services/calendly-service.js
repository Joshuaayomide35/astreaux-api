const axios = require('axios');
const {
  CALENDLY_CLIENT_ID,
  CALENDLY_CLIENT_SECRET,
  API_URL,
} = require('../config/constants');
const { AuthToken, Campaign } = require('../models');
const logger = require('../config/logger');
const {
  mapCalendlyUserReq,
  mapCalendlyEventsToDto,
} = require('../utill/mapper');
const { authKeyServices } = require('../utill/const');

const CALENDLY_BASE_URL = 'https://auth.calendly.com';
const CALENDLY_API_URL = 'https://api.calendly.com';
const normalizedUrl = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
const REDIRECT_URI = `${normalizedUrl}/integration/calendly/auth/callback`;

const calendlyGenerateAuthUrl = (state = '') => {
  const params = new URLSearchParams({
    client_id: CALENDLY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    state,
  });
  return `${CALENDLY_BASE_URL}/oauth/authorize?${params.toString()}`;
};

const calendlyExchangeCodeForTokens = async (code) => {
  try {
    const response = await axios.post(`${CALENDLY_BASE_URL}/oauth/token`, {
      client_id: CALENDLY_CLIENT_ID,
      client_secret: CALENDLY_CLIENT_SECRET,
      code,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    });

    return {
      access_token: response.data.access_token,
      refresh_token: response.data.refresh_token,
      expires_in: response.data.expires_in,
    };
  } catch (error) {
    logger.error(`Error refresh code for token calendly: ${error.message}`);
    throw error;
  }
};
const getCurrentCalendlyUser = async (accessToken) => {
  try {
    const response = await axios.get(`${CALENDLY_API_URL}/users/me`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });
    return response.data.resource;
  } catch (error) {
    logger.error(
      `Error fetching calendly user by accessToken: ${error.message}`
    );
    return null;
  }
};
const getCalendlyScheduledEvents = async (accessToken, status = 'active') => {
  if (!accessToken) return [];
  try {
    const user = await getCurrentCalendlyUser(accessToken);
    if (!user) return null;
    let url = `${CALENDLY_API_URL}/scheduled_events?user=${user.uri}`;
    if (status === 'active' || status === 'canceled') {
      url += `&status=${status}`;
    }
    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data.collection;
  } catch (error) {
    logger.error(
      `Error fetching calendly schedule events: ${error?.response?.data}`
    );
    return [];
  }
};
const getCalendlyScheduledEventsWithDescriptions = async (
  accessToken,
  status = 'active'
) => {
  try {
    const events = await getCalendlyScheduledEvents(accessToken, status);
    const eventsWithTypeData = await Promise.all(
      events.map(async (event) => {
        if (event.event_type) {
          try {
            const eventTypeResponse = await axios.get(event.event_type, {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
            });
            event.type = eventTypeResponse.data.resource;
          } catch (error) {
            logger.error(
              `Error fetching event type details: ${error?.response?.data}`
            );
            event.type = null;
          }
          try {
            const inviteeUrl = `${event.uri}/invitees`;
            const eventInviteesResponse = await axios.get(inviteeUrl, {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
            });
            const invitees = eventInviteesResponse.data.collection;
            event.invitees = invitees.map((invitee) => ({
              email: invitee.email,
              name: invitee.name,
            }));
          } catch (e) {
            logger.error(`Error fetching event invitee: ${e.message}`);
          }
        } else {
          event.type = null;
        }
        return event;
      })
    );
    const scheduleUrls = [
      ...new Set(eventsWithTypeData.map((event) => event.type.scheduling_url)),
    ];
    const campaignByScheduleUrl = await Campaign.findAll({
      where: { calendlyScheduleUrl: scheduleUrls },
      attributes: ['id', 'calendlyScheduleUrl', 'name'],
      raw: true,
    });
    return mapCalendlyEventsToDto(eventsWithTypeData, campaignByScheduleUrl);
  } catch (error) {
    logger.error(
      `Error fetching Calendly scheduled events: ${
        error?.response?.data || error.message
      }`
    );
    return null;
  }
};
const calendlyRefreshAccessToken = async (refreshToken) => {
  try {
    const response = await axios.post(`${CALENDLY_BASE_URL}/oauth/token`, {
      client_id: CALENDLY_CLIENT_ID,
      client_secret: CALENDLY_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });
    const { data } = response;
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in: data.expires_in,
    };
  } catch (error) {
    logger.error(
      `Error exchange calendly token by refresh token: ${error.message}`
    );
    throw error;
  }
};

const saveCalendlyTokens = async (tokens, userId) => {
  try {
    const {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: expiredIn,
    } = tokens;
    const expiredTime = new Date();
    expiredTime.setSeconds(expiredTime.getSeconds() + expiredIn);
    const existingToken = await AuthToken.findOne({
      where: { userId, service: authKeyServices.CALENDLY },
    });
    if (existingToken) {
      return await existingToken.update({
        accessToken,
        refreshToken,
        expiredTime,
      });
    }
    return await AuthToken.create({
      accessToken,
      refreshToken,
      expiredTime,
      userId,
      service: authKeyServices.CALENDLY,
    });
  } catch (error) {
    logger.error(
      `Error while saving or updating Calendly tokens: ${error.message}`
    );
    throw error;
  }
};
const calendlyLogoutByUserId = async (userId) => {
  await AuthToken.destroy({
    where: { userId, service: authKeyServices.CALENDLY },
  });
};
const getCalendlyAccessKeyByUserId = async (userId) => {
  try {
    const token = await AuthToken.findOne({
      where: { userId, service: authKeyServices.CALENDLY },
    });
    if (!token) {
      logger.debug(`No Calendly token found for user with ID ${userId}`);
      return null;
    }
    const currentTime = new Date().getTime();
    if (currentTime < token.expiredTime) {
      return token.accessToken;
    }
    const refreshedTokens = await calendlyRefreshAccessToken(
      token.refreshToken
    );
    const {
      access_token: newAccessToken,
      refresh_token: newRefreshToken,
      expires_in: newExpiredIn,
    } = refreshedTokens;
    const newExpiredTime = new Date().getTime() + newExpiredIn * 1000;
    await token.update({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiredTime: newExpiredTime,
    });
    return newAccessToken;
  } catch (error) {
    logger.error(
      `Error while retrieving or updating Calendly token for user ${userId}: ${error.message}`
    );
    throw error;
  }
};
const getCalendlyScheduledEventsByUserIdRequest = async (userId) => {
  try {
    const accessToken = await getCalendlyAccessKeyByUserId(userId);
    if (!accessToken) {
      logger.error(
        `Unable to retrieve access token for user with ID ${userId}`
      );
      return {
        status: 404,
        message: { message: 'Calendly account not found' },
      };
    }
    const calendlyScheduledEvents =
      await getCalendlyScheduledEventsWithDescriptions(accessToken);
    if (calendlyScheduledEvents === null) {
      return {
        status: 400,
        message: { message: 'Invalid calendly access key' },
      };
    }
    return {
      status: 200,
      message: calendlyScheduledEvents,
    };
  } catch (error) {
    logger.error(
      `Error fetching Calendly scheduled events for user ID ${userId}: ${
        error?.response?.data || error.message
      }`
    );
    return { status: 500, message: { message: 'Internal server error' } };
  }
};
const getCurrentCalendlyUserReq = async (userId) => {
  try {
    const accessToken = await getCalendlyAccessKeyByUserId(userId);
    if (!accessToken) {
      logger.error(
        `Unable to retrieve access token for user with ID ${userId}`
      );
      return {
        status: 404,
        message: { message: 'Calendly account not found' },
      };
    }
    const calendlyUser = await getCurrentCalendlyUser(accessToken);
    if (calendlyUser === null) {
      return {
        status: 400,
        message: { message: 'Invalid calendly access key' },
      };
    }
    return {
      status: 200,
      message: mapCalendlyUserReq(calendlyUser),
    };
  } catch (error) {
    logger.error(
      `Error fetching Calendly user for user ID ${userId}: ${
        error?.response?.data || error.message
      }`
    );
    return { status: 500, message: { message: 'Internal server error' } };
  }
};
module.exports = {
  calendlyGenerateAuthUrl,
  calendlyExchangeCodeForTokens,
  calendlyRefreshAccessToken,
  getCalendlyScheduledEvents,
  getCurrentCalendlyUser,
  saveCalendlyTokens,
  getCalendlyAccessKeyByUserId,
  getCalendlyScheduledEventsByUserIdRequest,
  getCurrentCalendlyUserReq,
  getCalendlyScheduledEventsWithDescriptions,
  calendlyLogoutByUserId,
};
