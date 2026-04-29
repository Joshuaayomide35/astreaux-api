const Joi = require('joi');
const { Agent } = require('../models');

const agentSchemaCreate = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
  title: Joi.string().optional().allow(''),
  country: Joi.string().required(),
  city: Joi.string().required(),
  biography: Joi.string().optional().allow(''),
  feedback: Joi.string().optional().allow(''),
  userId: Joi.string().uuid().required(),
  tone: Joi.string().optional(),
});

const agentSchemaUpdate = Joi.object({
  name: Joi.string().optional(),
  email: Joi.string().email().optional(),
  title: Joi.string().optional(),
  country: Joi.string().optional(),
  city: Joi.string().optional(),
  biography: Joi.string().optional(),
  feedback: Joi.string().optional(),
  tone: Joi.string().optional(),
});

const createAgent = async (data) => {
  const { error } = agentSchemaCreate.validate(data);
  if (error) {
    throw new Error(
      `Validation failed: ${error.details
        .map((detail) => detail.message)
        .join(', ')}`
    );
  }

  const agent = await Agent.create(data);

  return await Agent.findOne({
    where: { id: agent.id },
    include: ['user'],
  });
};

const updateAgent = async (id, data) => {
  const { error } = agentSchemaUpdate.validate(data);
  if (error) {
    throw new Error(
      `Validation failed: ${error.details
        .map((detail) => detail.message)
        .join(', ')}`
    );
  }
  data.id = id;
  return await Agent.update(data, {
    where: { id },
    returning: true,
    plain: true,
  });
};

const deleteAgent = async (id) => {
  return await Agent.destroy({ where: { id } });
};

const getAgent = async (id) => {
  return await Agent.findByPk(id, { include: ['user'] });
};

const getAgentsByUser = async (userId) => {
  return await Agent.findAll({ where: { userId }, include: ['user'] });
};

const deleteAgentsByUser = async (userId) => {
  return await Agent.destroy({ where: { userId } });
};

module.exports = {
  createAgent,
  updateAgent,
  deleteAgent,
  getAgent,
  getAgentsByUser,
  deleteAgentsByUser,
};
