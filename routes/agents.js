const express = require('express');
const passport = require('passport');
const agentService = require('../services/agent-service');
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
const featureAccessMiddleware = require('../helpers/featureAccessMiddleware');
const { featuresPlanNames } = require('../utill/const');
const {
  updateFeatureUsage,
  resetFeatureUsage,
} = require('../utill/planFeatureUtil');

const router = express.Router();

/**
 * @typedef {object} AgentCreationData
 * @property {string} name - Agent's name
 * @property {string} email - Agent's email
 * @property {string} title - Agent's title
 * @property {string} country - Agent's country
 * @property {string} city - Agent's city
 * @property {string} biography - Agent's biography
 * @property {string} feedback - Agent's feedback
 * @property {number} userId - User ID associated with the agent
 * @property {number} tone -Tone of the agent
 */

/**
 * POST /agents
 * @summary Create a new agent
 * @tags Agents
 * @param {AgentCreationData} request.body.required - Agent data
 * @return {object} 201 - Created agent
 */
router.post(
  '/',
  userAuthMiddleware,
  featureAccessMiddleware(featuresPlanNames.AGENT_PERSONA),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const creationData = { ...req.body, userId };
      const agent = await agentService.createAgent(creationData);
      if (req.user.subscription) {
        await updateFeatureUsage(req.user, featuresPlanNames.AGENT_PERSONA, 1);
      }
      res.status(201).json(agent);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * @typedef {object} AgentUpdateData
 * @property {string} name - Agent's name
 * @property {string} email - Agent's email
 * @property {string} title - Agent's title
 * @property {string} country - Agent's country
 * @property {string} city - Agent's city
 * @property {string} biography - Agent's biography
 * @property {string} feedback - Agent's feedback
 */

/**
 * PUT /agents/{id}
 * @summary Update an existing agent
 * @tags Agents
 * @param {UUID} id.path.required - Agent ID
 * @param {AgentUpdateData} request.body.required - Updated agent data
 * @return {object} 200 - Updated agent
 * @return {object} 404 - Agent not found
 */
router.put('/:id', passport.authenticate('jwt'), async (req, res) => {
  try {
    const data = req.body;
    const cleanedData = Object.fromEntries(
      Object.entries(data).filter(([_, value]) => {
        return value !== undefined && value !== null && value !== '';
      })
    );
    const updated = await agentService.updateAgent(req.params.id, cleanedData);
    if (updated) {
      const updatedAgent = await agentService.getAgent(req.params.id);
      res.status(200).json(updatedAgent);
    } else {
      res.status(404).json({ error: 'Agent not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /agents/{id}
 * @summary Get an agent by ID
 * @tags Agents
 * @param {UUID} id.path.required - Agent ID
 * @return {object} 200 - Agent details
 * @return {object} 404 - Agent not found
 */
router.get('/:id', passport.authenticate('jwt'), async (req, res) => {
  try {
    const agent = await agentService.getAgent(req.params.id);
    if (agent) {
      res.status(200).json(agent);
    } else {
      res.status(404).json({ error: 'Agent not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve agent' });
  }
});

/**
 * DELETE /agents/{id}
 * @summary Delete an agent by ID
 * @tags Agents
 * @param {UUID} id.path.required - Agent ID
 * @return {object} 204 - Agent deleted
 * @return {object} 404 - Agent not found
 */
router.delete('/:id', userAuthMiddleware, async (req, res) => {
  try {
    const deleted = await agentService.deleteAgent(req.params.id);
    await updateFeatureUsage(req.user, featuresPlanNames.AGENT_PERSONA, -1);
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ error: 'Agent not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete agent' });
  }
});

/**
 * GET /agents/users/me
 * @summary Get all agents by auth user
 * @tags Agents
 * @return {object[]} 200 - List of agents
 */
router.get('/users/me', passport.authenticate('jwt'), async (req, res) => {
  try {
    const agents = await agentService.getAgentsByUser(req.user.id);
    res.status(200).json(agents);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve agents' });
  }
});

/**
 * GET /agents/users/{userId}
 * @summary Get all agents by user ID
 * @tags Agents
 * @param {UUID} userId.path.required - User ID
 * @return {object[]} 200 - List of agents
 */
router.get('/users/:userId', passport.authenticate('jwt'), async (req, res) => {
  try {
    const { userId } = req.params;
    const agents = await agentService.getAgentsByUser(userId);
    res.status(200).json(agents);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve agents' });
  }
});

/**
 * DELETE /agents/users/me
 * @summary Delete all agents by user ID
 * @tags Agents
 * @param {UUID} userId.path.required - User ID
 * @return {object} 204 - Agents deleted
 * @return {object} 404 - Agents not found
 */
router.delete('/users/me', userAuthMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const deleted = await agentService.deleteAgentsByUser(userId);
    await resetFeatureUsage(req.user, featuresPlanNames.AGENT_PERSONA);
    if (deleted) {
      res.status(204).send();
    } else {
      res.status(404).json({ error: 'Agents not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete agents' });
  }
});

/**
 * DELETE /agents/users/{userId}
 * @summary Delete all agents by user ID
 * @tags Agents
 * @param {UUID} userId.path.required - User ID
 * @return {object} 204 - Agents deleted
 * @return {object} 404 - Agents not found
 */
router.delete(
  '/users/:userId',
  passport.authenticate('jwt'),
  async (req, res) => {
    try {
      const { userId } = req.params;
      const deleted = await agentService.deleteAgentsByUser(userId);
      if (deleted) {
        res.status(204).send();
      } else {
        res.status(404).json({ error: 'Agents not found' });
      }
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete agents' });
    }
  }
);

module.exports = router;
