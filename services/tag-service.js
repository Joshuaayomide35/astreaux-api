const { Lead, Tag, LeadTags } = require('../models');
const logger = require('../config/logger');

async function addTagToLead(leadId, tagName) {
  const lead = await Lead.findByPk(leadId);
  if (!lead) {
    throw new Error('Lead not found');
  }
  const { customerId } = lead;
  let tag = await Tag.findOne({ where: { name: tagName, userId: customerId } });
  if (!tag) {
    tag = await Tag.create({ name: tagName, userId: customerId });
  }
  const existingLink = await LeadTags.findOne({
    where: { leadId: lead.id, tagId: tag.id },
  });
  if (!existingLink) {
    await LeadTags.create({
      leadId: lead.id,
      tagId: tag.id,
      userId: customerId,
    });
  }
}

async function removeTagFromLead(leadId, tagName) {
  const lead = await Lead.findByPk(leadId);
  if (!lead) {
    throw new Error('Lead not found');
  }
  const { customerId } = lead;
  const tag = await Tag.findOne({
    where: { name: tagName, userId: customerId },
  });
  if (tag) {
    await LeadTags.destroy({ where: { leadId: lead.id, tagId: tag.id } });
  } else {
    throw new Error('Tag not found for this user');
  }
}
async function getTagsByUser(userId) {
  try {
    return await Tag.findAll({ where: { userId } });
  } catch (error) {
    logger.error('Error fetching tags:', error);
    return [];
  }
}
async function getLeadWithTagsByLeadId(leadId) {
  try {
    return await Lead.findByPk(leadId, {
      include: [
        {
          model: Tag,
          through: { attributes: [] },
        },
      ],
    });
  } catch (error) {
    logger.error('Error fetching lead with tags:', error);
    return null;
  }
}
async function getLeadWithTagByEmail(email) {
  try {
    return await Lead.findOne({
      where: { email },
      include: [
        {
          model: Tag,
          through: { attributes: [] },
        },
      ],
    });
  } catch (error) {
    logger.error('Error fetching lead with tags by email:', error);
    return null;
  }
}

async function getLeadWithTagByCustomerId(customerId) {
  try {
    return await Lead.findAll({
      where: { customerId },
      include: [
        {
          model: Tag,
          through: { attributes: [] },
        },
      ],
    });
  } catch (error) {
    logger.error('Error fetching lead with tags by customerId:', error);
    return [];
  }
}
async function createTag(userId, name) {
  try {
    let tag = await Tag.findOne({ where: { name, userId } });
    if (!tag) {
      tag = await Tag.create({ name, userId });
    }
    return tag;
  } catch (error) {
    logger.error('Error creating tag:', error);
    throw new Error('Unable to create tag');
  }
}
async function getTagsByLead(leadId) {
  try {
    const lead = await Lead.findByPk(leadId, {
      include: [
        {
          model: Tag,
          through: { attributes: [] }, // Вибрати тільки атрибути з моделі Tag
        },
      ],
    });

    if (!lead) {
      throw new Error('Lead not found');
    }

    return lead.Tags;
  } catch (error) {
    logger.error('Error fetching tags by lead:', error);
    return [];
  }
}
async function removeTag(tagId) {
  try {
    await Tag.destroy({ where: { id: tagId } });
  } catch (error) {
    logger.error('Error removing tag:', error);
    throw new Error('Unable to remove tag');
  }
}
module.exports = {
  addTagToLead,
  removeTagFromLead,
  getTagsByUser,
  getLeadWithTagByCustomerId,
  getLeadWithTagByEmail,
  getLeadWithTagsByLeadId,
  createTag,
  removeTag,
  getTagsByLead,
};
