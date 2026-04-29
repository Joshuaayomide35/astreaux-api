const { Op } = require('sequelize');
const { Lead, Chat, CampaignLeads } = require('../models');
const sequelize = require('../config/db');
const logger = require('../config/logger');

const deleteLeadById = async (leadId) => {
  const transaction = await sequelize.transaction();
  try {
    const lead = await Lead.findByPk(leadId, { transaction });
    if (!lead) throw new Error(`Lead by id ${leadId} is not found!`);

    lead.isActive = false;
    await lead.save({ transaction });

    await Chat.update({ isActive: false }, { where: { leadId }, transaction });
    await CampaignLeads.update(
      { isActive: false },
      { where: { leadId }, transaction }
    );

    await transaction.commit();
    return true;
  } catch (e) {
    await transaction.rollback();
    logger.error(`Error deleting lead: ${e.message}`);
    return false;
  }
};

const filterNewLeads = async (leads, customerId) => {
  const whereConditions = leads.map((lead) => {
    const condition = { customerId, isActive: true };
    if (lead.email) condition.email = lead.email;
    if (lead.firstname) condition.firstname = lead.firstname;
    if (lead.lastname) condition.lastname = lead.lastname;
    if (lead.phone) condition.phone = lead.phone;
    return condition;
  });
  const existingLeads = await Lead.findAll({
    where: { [Op.or]: whereConditions },
  });
  const existingSet = new Set(
    existingLeads.map(
      ({ email, firstname, lastname, phone }) =>
        `${email ?? ''}|${firstname ?? ''}|${lastname ?? ''}|${phone ?? ''}`
    )
  );
  return leads.filter(
    ({ email, firstname, lastname, phone }) =>
      !existingSet.has(
        `${email ?? ''}|${firstname ?? ''}|${lastname ?? ''}|${phone ?? ''}`
      )
  );
};

module.exports = { deleteLeadById, filterNewLeads };
