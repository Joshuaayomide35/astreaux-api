const { Op, Sequelize } = require('sequelize');
const {
  Campaign,
  User,
  Chat,
  Subscription,
  SubscriptionPlan,
  PlanFeature,
  FeatureUsage,
} = require('../models');
const logger = require('../config/logger');
const { campaignStatus, platformList } = require('../utill/const');
const { isValidPlatform } = require('../utill/validator');
const { getUTCTomorrow } = require('../utill/util');
const { filterCampaignForStart } = require('../utill/filter');
const { createChatsByCampaign } = require('./chat-service');
const { sendInitMessages } = require('./messages-service');
const { sendCampaignStart, sendCampaignEnd } = require('./email-service');
const {
  receiveFromMetaAndSaveFacebookFormLeadsByCampaignId,
} = require('./facebook-form-lead-service');
const {
  addFacebookLeadsToCampaignByOriginCampaignId,
} = require('./campaign-leads-service');
const { shortenURLAndSave } = require('./url-shortify-service');

const createCampaign = async (data) => {
  data.status = campaignStatus.NEW;
  if (!data.importFacebookLeadsCampaignId)
    data.importFacebookLeadsCampaignId = undefined;
  try {
    if (!data.productLink) throw new Error('Product link is required');
    let createdCampaign = await Campaign.create(data);
    await shortenURLAndSave(data.productLink, createdCampaign.id);
    createdCampaign.productLink = data.productLink;
    createdCampaign = await createdCampaign.save();
    if (data.importFacebookLeadsCampaignId) {
      await addFacebookLeadsToCampaignByOriginCampaignId(
        data.importFacebookLeadsCampaignId,
        createdCampaign.id
      );
    }
    return createdCampaign;
  } catch (err) {
    logger.error(err);
    return null;
  }
};

const getCampaignsByUserId = async (
  userId,
  status = null,
  withRealTextLink = true
) => {
  try {
    const searchData = {
      where: { userId, isHidden: false },
    };
    if (status) {
      searchData.where.status = status;
    }
    const campaigns = await Campaign.findAll(searchData);

    const campaignIds = campaigns.map((c) => c.id);
    const campaignsChats = await Chat.findAll({
      where: { campaignId: campaignIds },
    });

    return campaigns.map((campaign) => {
      campaign.dataValues.conversationsCount =
        campaignsChats.filter((c) => c.campaignId === campaign.id).length || 0;
      if (withRealTextLink && campaign.dataValues.shortenedUrl) {
        campaign.dataValues.productLink = campaign.dataValues.shortenedUrl.url;
      }
      return campaign;
    });
  } catch (err) {
    logger.error(err);
    return [];
  }
};

const getCampaignById = async (id, withRealTextLink = false) => {
  try {
    const campaign = await Campaign.findByPk(id);
    if (withRealTextLink) {
      campaign.dataValues.productLink = campaign.dataValues.shortenedUrl.url;
    }
    return campaign;
  } catch (err) {
    logger.error(err);
    return null;
  }
};

const updateCampaign = async (data) => {
  try {
    data.platforms = data?.platforms?.map((p) => p.toUpperCase()) || undefined;
    if (data.platforms && data.platforms.length > 0) {
      const validPlatformsCount = data.platforms.filter((p) =>
        isValidPlatform(p)
      ).length;
      const isValidPlatforms = validPlatformsCount === data.platforms.length;
      if (!isValidPlatforms) return null;
    }
    const campaign = await Campaign.findByPk(data.id, {
      include: ['shortenedUrl'],
    });
    if (!campaign) return null;
    if (
      data.productLink &&
      !campaign.shortenedUrl &&
      !data.productLink.includes('/api/redirect')
    ) {
      data.productLink = (
        await shortenURLAndSave(data.productLink, campaign.id)
      ).shortedUrl;
    } else if (
      data.productLink &&
      campaign.shortenedUrl.url !== data.productLink &&
      !data.productLink.includes('/api/redirect')
    ) {
      await campaign.shortenedUrl.update({ url: data.productLink });
      data.productLink = undefined;
    }
    const { id, ...updateData } = data;
    await campaign.update(updateData);
    return campaign;
  } catch (err) {
    logger.error(err);
    throw err;
  }
};

const deleteCampaignById = async (id) => {
  try {
    const campaign = await Campaign.findByPk(id);
    if (!campaign) return false;
    campaign.status = campaignStatus.CLOSED;
    campaign.isHidden = true;
    await campaign.save();
    return true;
  } catch (err) {
    logger.error(err);
    return false;
  }
};

const deleteAllCampaignsByUserId = async (userId) => {
  try {
    await Campaign.update(
      { status: campaignStatus.CLOSED, isHidden: true },
      { where: { userId } }
    );
    return true;
  } catch (err) {
    logger.error(err);
    return false;
  }
};

const startCampaign = async () => {
  let campaignsThatStartToday = await Campaign.findAll({
    where: {
      status: campaignStatus.NEW,
      startDate: { [Op.lt]: getUTCTomorrow() },
      isHidden: false,
    },
    include: [
      {
        model: User,
        as: 'User',
        attributes: {
          include: [
            [
              Sequelize.literal(
                `(SELECT COALESCE(COUNT(*), 0) 
              FROM "Campaigns" AS c 
              WHERE c."userId" = "User".id 
              AND c."status" = '${campaignStatus.ACTIVE}')`
              ),
              'campaignCount',
            ],
          ],
        },
        include: [
          {
            model: Subscription,
            as: 'subscription',
            required: false,
            include: [
              {
                model: SubscriptionPlan,
                as: 'subscriptionPlan',
                include: [
                  {
                    model: PlanFeature,
                    as: 'features',
                    include: [
                      {
                        model: FeatureUsage,
                        required: false,
                        as: 'featureUsage',
                        separate: true,
                        attributes: {
                          exclude: ['createdAt', 'updatedAt'],
                        },
                      },
                    ],
                  },
                ],
                required: false,
              },
            ],
          },
        ],
      },
      'campaignAttachmentData',
    ],
  });
  const filteredCampaigns = await Promise.all(
    campaignsThatStartToday.map(async (campaign) => {
      if (campaign.platforms.includes(platformList.SMS)) {
        if (campaign.phoneId) {
          return campaign;
        }
        campaign.status = campaignStatus.INVALID;
        await campaign.save();
        return null;
      }
      return campaign;
    })
  );
  campaignsThatStartToday = filteredCampaigns.filter(
    (campaign) => campaign !== null
  );
  const neededCampaigns = campaignsThatStartToday.filter((c) => {
    const time = c.launchTime;
    const date = c.startDate;
    const timezone = c.timeZone;
    return filterCampaignForStart(date, time, timezone);
  });
  for (let i = 0; i < neededCampaigns.length; i++) {
    const campaign = neededCampaigns[i];
    const isSms =
      campaign.platforms.includes(platformList.SMS) &&
      campaign.isFacebookAdConnected;
    if (
      campaign.platforms.includes(platformList.INSTAGRAM) ||
      campaign.platforms.includes(platformList.FACEBOOK) ||
      isSms
    ) {
      try {
        let platform = platformList.FACEBOOK;
        if (campaign.platforms.includes(platformList.INSTAGRAM))
          platform = platformList.INSTAGRAM;
        await receiveFromMetaAndSaveFacebookFormLeadsByCampaignId(
          campaign.id,
          platform,
          isSms
        );
      } catch (err) {
        logger.error('Error by saving facebook form leads', err);
      }
    }
    await createChatsByCampaign(campaign);
    campaign.status = campaignStatus.ACTIVE;
    await campaign.save();
    logger.info(`Campaign ${campaign.id} has been started`);
    await sendInitMessages(campaign);
    try {
      const { email } = campaign.User;
      const fullName = `${campaign.User.firstName} ${campaign.User.lastName}`;
      await sendCampaignStart({
        to: email,
        campaignName: campaign.name,
        fullName,
      });
    } catch (e) {
      logger.error(
        `Error sending campaign start email to ${campaign.email}: ${e}.`
      );
    }
  }
};
const endCampaigns = async () => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(today.getUTCDate() + 1);
  const campaignsThatEndToday = await Campaign.findAll({
    where: {
      status: campaignStatus.ACTIVE,
      endDate: {
        [Op.lt]: tomorrow,
      },
      isHidden: false,
    },
    include: ['User'],
  });
  const updatePromises = [];
  const emailPromises = [];

  campaignsThatEndToday.forEach((campaign) => {
    const timezoneOffset = campaign.timeZone * 60 * 60 * 1000;
    const campaignEndDate = new Date(
      campaign.endDate.getTime() + timezoneOffset
    );

    if (campaignEndDate < today) {
      campaign.status = campaignStatus.CLOSED;
      updatePromises.push(campaign.save());

      const { email } = campaign.User;
      const fullName = `${campaign.User.firstName} ${campaign.User.lastName}`;
      emailPromises.push(
        sendCampaignEnd({
          to: email,
          campaignName: campaign.name,
          fullName,
        })
      );

      logger.info(`Campaign ${campaign.id} has been closed`);
    }
  });

  try {
    await Promise.all(updatePromises);
    await Promise.all(emailPromises);
  } catch (e) {
    logger.error(`Error processing campaigns: ${e}`);
  }
};
const addNumberToCampaign = async (campaign, number) => {
  try {
    campaign.phoneId = number;
    await campaign.save();
    return true;
  } catch (err) {
    logger.error(
      `Error adding phone number to campaign:${JSON.stringify({
        campaign: campaign.id,
        number,
      })}`
    );
    return false;
  }
};

const changeCampaignStatus = async (campaignId, status) => {
  try {
    const campaign = await Campaign.findOne({
      where: { id: campaignId },
      include: [
        {
          model: User,
          attributes: ['firstName', 'lastName', 'email'],
          as: 'User',
        },
      ],
    });
    const actualStatus = campaign.status;
    if (actualStatus === campaignStatus.CLOSED) {
      return false;
    }
    if (status === campaignStatus.CLOSED) {
      try {
        const { email } = campaign.User;
        const fullName = `${campaign.User.firstName} ${campaign.User.lastName}`;
        await sendCampaignEnd({
          to: email,
          campaignName: campaign.name,
          fullName,
        });
      } catch (e) {
        logger.error(
          `Error sending campaign end email to ${campaign.User.email}: ${e}.`
        );
      }
    }
    campaign.status = status;
    await campaign.save();
    return true;
  } catch (err) {
    logger.error(`Error stopping campaign with id: ${campaignId}`);
    return false;
  }
};
const assignAgentToCampaign = async (campaignId, agentId) => {
  try {
    const [updatedRows] = await Campaign.update(
      { agentId },
      { where: { id: campaignId }, returning: true }
    );
    return updatedRows > 0;
  } catch (error) {
    logger.error('Error assigning agent to campaign:', error);
    return false;
  }
};

const removeAgentFromCampaign = async (campaignId) => {
  return assignAgentToCampaign(campaignId, null);
};
module.exports = {
  createCampaign,
  getCampaignsByUserId,
  getCampaignById,
  updateCampaign,
  deleteCampaignById,
  deleteAllCampaignsByUserId,
  startCampaign,
  addNumberToCampaign,
  changeCampaignStatus,
  endCampaigns,
  assignAgentToCampaign,
  removeAgentFromCampaign,
};
