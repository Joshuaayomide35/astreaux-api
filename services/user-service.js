const { Op, literal } = require('sequelize');
const {
  User,
  Campaign,
  ServiceKey,
  CampaignAttachmentData,
  Subscription,
  SubscriptionPlan,
  PlanFeature,
  FeatureUsage,
} = require('../models');
const { campaignStatus, platformList } = require('../utill/const');

const findAllUsersWithCampaignByMetaPageId = async (
  pageId,
  platform = platformList.FACEBOOK
) => {
  return await User.findAll({
    include: [
      {
        model: Campaign.scope('serviceKeys'),
        as: 'campaigns',
        required: true,
        where: {
          id: {
            [Op.in]: literal(`(
            SELECT DISTINCT "campaignId" 
            FROM "ServiceKeys" 
            WHERE "serviceId" = '${pageId}'
          )`),
          },
          platforms: {
            [Op.contains]: [platform],
          },
        },
        include: [
          {
            model: ServiceKey,
            as: 'serviceKeys',
          },
          {
            model: CampaignAttachmentData,
            as: 'campaignAttachmentData',
          },
        ],
      },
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
              },
            ],
            required: false,
          },
        ],
      },
    ],
  });
};
const findCustomerAndActiveCampaignByMetaPageId = async (
  pageId,
  platform = platformList.FACEBOOK
) => {
  if (platform === platformList.SMS) return {};
  let campaign;
  let customer;
  const customers = await findAllUsersWithCampaignByMetaPageId(
    pageId,
    platform
  );

  customers.some((customerEl) => {
    return customerEl.campaigns.some((campaignEl) => {
      if (
        campaignEl.status === campaignStatus.ACTIVE ||
        campaignEl.status === campaignStatus.NEW
      ) {
        campaign = campaignEl;
        customer = customerEl;
        return true;
      }
      return false;
    });
  });

  return { campaign, customer };
};
module.exports = {
  findAllUsersWithCampaignByMetaPageId,
  findCustomerAndActiveCampaignByMetaPageId,
};
