const { Op } = require('sequelize');
const {
  FacebookAd,
  Campaign,
  Lead,
  FacebookFormLead,
  ServiceKey,
  CampaignLeads,
} = require('../models');

const { campaignStatus, platformList } = require('../utill/const');
const logger = require('../config/logger');
const { isValidFacebookFormLead } = require('../utill/validator');
const {
  normalizeFacebookFormLead,
  mapFacebookFormLeadDataToLead,
  mapLeadFields,
} = require('../utill/mapper');
const {
  getFacebookLeadsByAdId,
  getFacebookAccessTokenByUserId,
  getFacebookPages,
  getFacebookLeadgenFormsWithLeadsByPageList,
} = require('./facebook/facebook-service');
const { sendInitMessages } = require('./messages-service');
const { createChatsByCampaign } = require('./chat-service');
const { addCampaignLeadsByCampaignId } = require('./campaign-leads-service');
const { saveLeadsToDB } = require('./import-service');
const { filterNewLeads } = require('./lead-service');

const saveFacebookFormLeads = async (
  formLeads,
  formId,
  platform,
  { isSms, campaignId } = { isSms: false, campaignId: null }
) => {
  console.log({ saveFacebookFormLeadsFormLeads: formLeads });
  const facebookAd = await FacebookAd.findOne({
    where: {
      leadGenFormId: formId,
    },
    include: [
      {
        model: Campaign,
        as: 'campaign',
        where: {
          status: {
            [Op.or]: [campaignStatus.ACTIVE, campaignStatus.NEW],
          },
        },
      },
    ],
  });
  if (!facebookAd) {
    logger.error(`No active campaign found for form ID: ${formId}`);
    return [];
  }
  const { userId } = facebookAd.campaign;
  console.log({ formLeads });
  const validLeads = formLeads
    .map(normalizeFacebookFormLead)
    .filter(isValidFacebookFormLead)
    .map((lead) => mapFacebookFormLeadDataToLead(lead, userId, platform));
  console.log({ validLeads });
  const createdLeads = await Lead.bulkCreate(validLeads);
  console.log({ createdLeads: createdLeads.map((l) => l.dataValues) });
  const facebookFormLeadData = createdLeads
    .map((lead) => {
      const formLead = formLeads.find(
        (fl) => fl.firstname === lead.firstname && fl.lastname === lead.lastname
      );
      console.log({ formLeads, lead });
      return formLead
        ? {
            facebookAdId: facebookAd.id,
            leadGenFormId: formId,
            leadId: lead.id,
            name: formLead.firstName,
            surname: formLead.lastName,
            phone: formLead.phone,
            email: formLead.email,
          }
        : null;
    })
    .filter(Boolean);
  console.log({ facebookFormLeadData });
  if (isSms && campaignId) {
    await addCampaignLeadsByCampaignId(
      campaignId,
      createdLeads.map((c) => c.id)
    );
  }
  console.log({ facebookFormLeadData });
  return FacebookFormLead.bulkCreate(facebookFormLeadData);
};
const receiveFromMetaAndSaveFacebookFormLeadsByCampaignId = async (
  campaignId,
  platform,
  isSms
) => {
  try {
    const facebookAd = await FacebookAd.findOne({
      where: {
        campaignId,
      },
      include: [
        {
          model: Campaign,
          as: 'campaign',
          where: {
            status: campaignStatus.NEW,
          },
        },
        {
          model: ServiceKey,
          as: 'pageCredentials',
        },
      ],
    });
    if (!facebookAd) {
      logger.warn(
        `No active campaign or connected facebook ad found by id: ${campaignId}`
      );
      return [];
    }
    if (!facebookAd.leadGenFormId) {
      logger.info(
        `No leadGen form ID found for campaign ID: ${campaignId} in Facebook Ad`
      );
    }
    const pageAccessToken = facebookAd.pageCredentials.key;
    const facebookFormLeads = await getFacebookLeadsByAdId(
      facebookAd.facebookAdId,
      pageAccessToken
    );
    return saveFacebookFormLeads(
      facebookFormLeads,
      facebookAd.leadGenFormId,
      platform,
      { isSms, campaignId }
    );
  } catch (err) {
    logger.error(
      `receiveFromMetaAndSaveFacebookFormLeadsByCampaignId: ${err.message}`
    );
    return [];
  }
};

const getFacebookLeadsByUserId = async (userId) => {
  const userLeadFormsRaw = await FacebookFormLead.findAll({
    where: {},
    include: [
      {
        model: Lead,
        as: 'lead',
        where: { customerId: userId },
      },
      {
        model: FacebookAd,
        as: 'facebookAd',
        include: ['campaign'],
      },
    ],
    attributes: ['leadGenFormId', 'id'],
  });

  const groupedData = userLeadFormsRaw.reduce((acc, item) => {
    const { leadGenFormId } = item;

    if (acc[leadGenFormId]) {
      acc[leadGenFormId].leadCount += 1;
    } else {
      acc[leadGenFormId] = {
        leadGenFormId,
        leadCount: 1,
        facebookAds: [],
      };
    }

    if (item.facebookAd) {
      acc[leadGenFormId].facebookAds.push({
        ...item.facebookAd.toJSON(),
      });
    }

    return acc;
  }, {});

  const result = Object.values(groupedData);
  const uniqueRecords = new Map();

  result.forEach((form) => {
    form.facebookAds.forEach((ad) => {
      const key = `${ad.facebookAdId}-${form.leadGenFormId}-${ad.campaign.id}`;
      if (!uniqueRecords.has(key)) {
        uniqueRecords.set(key, {
          facebookAdName: ad.facebookAdName,
          facebookAdId: ad.facebookAdId,
          facebookAdDescription: ad.adMessage,
          facebookFormLeadId: form.leadGenFormId,
          campaignName: ad.campaign.name,
          campaignId: ad.campaign.id,
          leadCount: form.leadCount,
        });
      }
    });
  });

  return Array.from(uniqueRecords.values());
};

const saveFacebookFormLeadsAndAssignToActiveCampaigns = async (
  formLeads,
  leadgenFormId,
  platform
) => {
  console.log(JSON.stringify({ formLeads, leadgenFormId, platform }, null, 2));
  if (formLeads.length > 0) {
    const createdFormLeads = await saveFacebookFormLeads(
      formLeads,
      leadgenFormId,
      platform
    );
    console.log(JSON.stringify({ createdFormLeads }));
    const activeCampaignsByConnectedLeadgenFormId = await Campaign.findAll({
      where: {
        status: campaignStatus.ACTIVE,
      },
      include: {
        association: 'facebookAd',
        where: { leadGenFormId: leadgenFormId },
      },
    });
    console.log(JSON.stringify({ activeCampaignsByConnectedLeadgenFormId }));

    if (
      activeCampaignsByConnectedLeadgenFormId &&
      activeCampaignsByConnectedLeadgenFormId.length > 0
    ) {
      const promises = activeCampaignsByConnectedLeadgenFormId.map(
        async (activeCampaignByConnectedLeadgenFormId) => {
          try {
            const createdLeadsByFormLeads = await Lead.findAll({
              include: [
                {
                  association: 'facebookFormLeads',
                  where: { id: createdFormLeads.map((l) => l.id) },
                },
              ],
            });
            console.log(JSON.stringify({ createdLeadsByFormLeads }));
            const campaignLeadsCreationData = createdLeadsByFormLeads.map(
              (lead) => ({
                campaignId: activeCampaignByConnectedLeadgenFormId.id,
                leadId: lead.id,
              })
            );
            console.log(JSON.stringify({ campaignLeadsCreationData }));
            await CampaignLeads.bulkCreate(campaignLeadsCreationData);
            await createChatsByCampaign(
              activeCampaignByConnectedLeadgenFormId,
              createdLeadsByFormLeads
            );
            console.log({
              activeCampaignByConnectedLeadgenFormId,
              createdLeadsByFormLeads,
            });
            await sendInitMessages(
              activeCampaignByConnectedLeadgenFormId,
              createdLeadsByFormLeads
            );
          } catch (e) {
            logger.error(`Error saving form leads: ${e.message}`);
          }
        }
      );
      return await Promise.all(promises);
    }
    return [];
  }
  return [];
};
const mapLeadgenLeadToLead = (
  leadgenLeadData,
  userId,
  platform = platformList.FACEBOOK
) => {
  const mappedLead = mapLeadFields(leadgenLeadData);
  const normalizedLead = normalizeFacebookFormLead(mappedLead);
  return mapFacebookFormLeadDataToLead(normalizedLead, userId, platform);
};

const syncFacebookLeads = async (user) => {
  const accessToken = await getFacebookAccessTokenByUserId(user.id);
  const pages = await getFacebookPages(accessToken);
  const leadgenFormsWithPagesAndLeads =
    await getFacebookLeadgenFormsWithLeadsByPageList(pages);
  const leadgenFormLeads = leadgenFormsWithPagesAndLeads
    .flatMap((form) => form?.leadgenForms?.flatMap((lf) => lf?.leads?.data))
    .filter((lead) => !!lead);
  const mappedLeads = leadgenFormLeads.map((leadgenLead) =>
    mapLeadgenLeadToLead(leadgenLead, user.id)
  );
  const newLeads = await filterNewLeads(mappedLeads, user.id);
  const saveResult = await saveLeadsToDB(
    newLeads,
    user.id,
    platformList.FACEBOOK
  );
  return {
    saved: saveResult?.length || 0,
    exists: (mappedLeads?.length || 0) - (saveResult?.length || 0),
  };
};
module.exports = {
  saveFacebookFormLeads,
  receiveFromMetaAndSaveFacebookFormLeadsByCampaignId,
  getFacebookLeadsByUserId,
  saveFacebookFormLeadsAndAssignToActiveCampaigns,
  syncFacebookLeads,
};
