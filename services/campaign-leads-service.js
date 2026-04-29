const {
  CampaignLeads,
  Lead,
  Tag,
  FacebookAd,
  FacebookFormLead,
  Campaign,
} = require('../models');
const logger = require('../config/logger');
const {
  isValidEmail,
  isValidFacebookLink,
  isValidPhoneNumber,
  isValidInstagramLink,
} = require('../utill/validator');
const { platformList, campaignStatus } = require('../utill/const');

const getCampaignLeadsByCampaignId = async (campaignId) => {
  try {
    const campaignLeads = await CampaignLeads.findAll({
      where: { campaignId },
      include: [
        {
          model: Lead,
          as: 'lead',
          include: [
            {
              model: Tag,
              through: { attributes: [] },
            },
          ],
        },
      ],
    });
    return campaignLeads.map((campaignLead) => campaignLead.lead);
  } catch (error) {
    logger.error('Error fetching campaign leads:', error);
    return [];
  }
};

const createCampaignLeadsByCampaignId = async (campaignId, data, userId) => {
  try {
    const newLead = await Lead.create({
      customerId: userId,
      city: data.city,
      email: data.email,
      firstname: data.firstname,
      lastname: data.lastname,
      company: data.company,
      phone: data.phone,
      jobtitle: data.jobtitle,
      state: data.state,
      facebook: data.facebook,
      instagram: data.instagram,
    });

    await CampaignLeads.create({
      campaignId,
      leadId: newLead.id,
    });

    return newLead;
  } catch (error) {
    logger.error('Error creating campaign lead:', error);
    return null;
  }
};

const addCampaignLeadsByCampaignId = async (campaignId, leadIds) => {
  const campaignLeads = leadIds.map((leadId) => ({ campaignId, leadId }));
  try {
    return await CampaignLeads.bulkCreate(campaignLeads);
  } catch (err) {
    logger.error(err);
    return [];
  }
};

const deleteCampaignLeadByCampaignIdAndLeadId = async (campaignId, leadId) => {
  try {
    await CampaignLeads.destroy({ where: { campaignId, leadId } });
    return true;
  } catch (err) {
    logger.error(err);
    return false;
  }
};

const getLeadPlatformsByLead = (lead) => {
  const platforms = [];
  if (!lead) return platforms;
  if (lead.email && isValidEmail(lead.email)) {
    platforms.push(platformList.EMAIL);
  }
  if (lead.phone && isValidPhoneNumber(lead.phone)) {
    platforms.push(platformList.WHATSAPP);
  }
  if (lead.phone && isValidPhoneNumber(lead.phone)) {
    platforms.push(platformList.SMS);
  }
  if (lead.facebook && isValidFacebookLink(lead.facebook)) {
    platforms.push(platformList.FACEBOOK);
  }
  if (lead.instagram && isValidInstagramLink(lead.instagram)) {
    platforms.push(platformList.INSTAGRAM);
  }
  return platforms;
};

const addFacebookLeadsToCampaignByOriginCampaignId = async (
  originCampaignId,
  sourceCampaignId
) => {
  const neededLeads = (
    await Lead.findAll({
      attributes: ['id'],
      include: [
        {
          model: FacebookFormLead,
          as: 'facebookFormLeads',
          include: [
            {
              model: FacebookAd,
              as: 'facebookAd',
              where: { campaignId: originCampaignId },
              required: true,
            },
          ],
        },
      ],
    })
  ).filter((lead) => lead.facebookFormLeads.length > 0);
  if (neededLeads) {
    const uniqueLeadIds = [...new Set(neededLeads.map((lead) => lead.id))];
    const campaignLeadCreationData = uniqueLeadIds.map((leadId) => ({
      leadId,
      campaignId: sourceCampaignId,
    }));
    return await CampaignLeads.bulkCreate(campaignLeadCreationData);
  }
  return [];
};

const updateCampaignLeads = async (campaignId, leadIds) => {
  try {
    const campaign = await Campaign.findByPk(campaignId);
    if (!campaign) return false;
    const existingCampaignLeads = await CampaignLeads.findAll({
      where: { campaignId },
    });
    if (campaign.status === campaignStatus.NEW) {
      const leadIdsToDelete =
        existingCampaignLeads
          .filter((cl) => !leadIds.find((l) => l === cl.leadId))
          .map((cl) => cl.leadId) || [];
      await CampaignLeads.destroy({
        where: { campaignId, leadId: leadIdsToDelete },
      });
    }
    const newLeadIds = leadIds.filter(
      (l) => !existingCampaignLeads.find((ecl) => ecl.leadId === l)
    );
    await addCampaignLeadsByCampaignId(campaignId, newLeadIds);
    return await CampaignLeads.findAll({
      where: { campaignId },
      include: ['lead'],
    });
  } catch (error) {
    logger.error('Error updating campaign leads:', error);
    return false;
  }
};
module.exports = {
  getCampaignLeadsByCampaignId,
  createCampaignLeadsByCampaignId,
  addCampaignLeadsByCampaignId,
  deleteCampaignLeadByCampaignIdAndLeadId,
  getLeadPlatformsByLead,
  addFacebookLeadsToCampaignByOriginCampaignId,
  updateCampaignLeads,
};
