const router = require('express').Router();
const passport = require('passport');
const { isValidCampaignData } = require('../utill/validator');
const {
  createCampaign,
  getCampaignsByUserId,
  getCampaignById,
  deleteCampaignById,
  deleteAllCampaignsByUserId,
  updateCampaign,
  changeCampaignStatus,
  assignAgentToCampaign,
  removeAgentFromCampaign,
} = require('../services/campaign-service');
const { campaignStatus, featuresPlanNames } = require('../utill/const');
const { mapStatusByRequestToCampaignStatus } = require('../utill/mapper');
const {
  generateInitialMessageByCampaignId,
} = require('../services/messages-service');
const {
  getFacebookLeadsByUserId,
} = require('../services/facebook-form-lead-service');
const userAuthMiddleware = require('../helpers/userAuthMiddleware');
const featureAccessMiddleware = require('../helpers/featureAccessMiddleware');
const { calculateGPTTokensByText } = require('../utill/util');
const { updateFeatureUsage } = require('../utill/planFeatureUtil');

/**
 * POST /api/campaigns
 * @summary Create campaign
 * @tags Campaign
 * @param {Campaign} request.body - Campaign Data
 * @return {Campaign} 200 - Created campaign
 */
router.post(
  '/',
  userAuthMiddleware,
  featureAccessMiddleware(featuresPlanNames.CAMPAIGN_KEYS),
  async (req, res) => {
    const data = req.body;
    const userId = req.user.id;
    const isValid = isValidCampaignData(data);
    let isSms = false;
    if (data.platforms.find((p) => p.toLowerCase() === 'sms')) {
      isSms = true;
      const canAccessToAbility = await featureAccessMiddleware(
        featuresPlanNames.SMS
      ).checkAccess(null, req.user);
      if (!canAccessToAbility) {
        return res.status(403).json({ message: 'Access to feature denied' });
      }
    }
    if (isValid.isValid) {
      const createdCampaign = await createCampaign({ ...data, userId });
      if (createdCampaign) {
        if (req.user.subscription) {
          await updateFeatureUsage(
            req.user,
            featuresPlanNames.CAMPAIGN_KEYS,
            1
          );
          // eslint-disable-next-line max-depth
          // if (isSms) {
          //   await updateFeatureUsage(req.user, featuresPlanNames.SMS, 1);
          // }
        }
        res.json(createdCampaign);
      } else {
        res.status(500).json('Something went wrong!');
      }
    } else {
      res.status(400).json(isValid.err);
    }
  }
);

/**
 * GET /api/campaigns/me
 * @summary Get user campaign
 * @tags Campaign
 * @return {List<Campaign>} 200 - User campaigns
 */
router.get('/me', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  const campaignsByUserId = await getCampaignsByUserId(userId, null, true);
  res.json(campaignsByUserId);
});

/**
 * GET /api/campaigns/me/:campaignId
 * @summary Get user campaign by id
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @return {List<Campaign>} 200 - User campaigns
 */
router.get(
  '/me/:campaignId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId } = req.params;
    const campaignById = await getCampaignById(campaignId, true);
    res.json(campaignById);
  }
);

/**
 * DELETE /api/campaigns/:campaignId
 * @summary Delete campaign by id
 * @param {string} campaignId.path - Id of campaign
 * @tags Campaign
 * @return {boolean} 200 - isDeleted
 */
router.delete(
  '/:campaignId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId } = req.params;
    const isDeleted = await deleteCampaignById(campaignId);
    res.json(isDeleted);
  }
);
router.get(
  '/:campaignId/initialMessageGenerate',
  userAuthMiddleware,
  // featureAccessMiddleware(featuresPlanNames.AI_MESSAGING),
  async (req, res) => {
    const { campaignId } = req.params;
    const initialMessage = await generateInitialMessageByCampaignId(campaignId);
    // const tokenLength = calculateGPTTokensByText(initialMessage);
    // await updateFeatureUsage(
    //   req.user,
    //   featuresPlanNames.AI_MESSAGING,
    //   tokenLength
    // );
    res.send(initialMessage);
  }
);

/**
 * DELETE /api/campaigns/user/me
 * @summary Delete all user campaigns
 * @tags Campaign
 * @return {boolean} 200 - isDeleted
 */
router.delete('/user/me', passport.authenticate('jwt'), async (req, res) => {
  const userId = req.user.id;
  const isDeleted = await deleteAllCampaignsByUserId(userId);
  res.json(isDeleted);
});

/**
 * PATCH /api/campaigns/:campaignId
 * @summary Update campaign
 * @tags Campaign
 * @param {Campaign} request.body - Campaign Data
 * @param {string} campaignId.path - Id of campaign
 * @return {boolean} 200 - isUpdated
 */
router.patch('/:campaignId', passport.authenticate('jwt'), async (req, res) => {
  const data = req.body;
  const { campaignId } = req.params;
  const updatedCampaign = await updateCampaign({ ...data, id: campaignId });
  if (updatedCampaign) {
    res.json(updatedCampaign);
  } else {
    res.status(500).json('Something went wrong!');
  }
});

/**
 * POST /api/campaigns/:campaignId/agent/:agentId/assign
 * @summary Assign agent to campaign
 * @tags Campaign
 * @param {string} agentId.request.body - Id of agent
 * @param {string} campaignId.path - Id of campaign
 * @return {boolean} 200 - isAssigned
 * @return {boolean} 404 - Not found agent or campaign
 * @return {boolean} 500 - Failed to assign agent to campaign
 */
router.post(
  '/:campaignId/agent/:agentId/assign',
  passport.authenticate('jwt'),
  async (req, res) => {
    try {
      const { campaignId, agentId } = req.params;
      const updatedCampaign = await assignAgentToCampaign(campaignId, agentId);
      res.status(updatedCampaign ? 200 : 404).json({ status: updatedCampaign });
    } catch {
      res.status(500).json({ error: 'Failed to assign agent to campaign' });
    }
  }
);
/**
 * DELETE /api/campaigns/:campaignId/agent
 * @summary Remove agent to campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @return {boolean} 200 - isAssigned
 * @return {boolean} 404 - Not found agent or campaign
 * @return {boolean} 500 - Failed to removing agent from campaign
 */
router.delete(
  '/:campaignId/agent',
  passport.authenticate('jwt'),
  async (req, res) => {
    try {
      const { campaignId } = req.params;
      const updatedCampaign = await removeAgentFromCampaign(campaignId);
      res.status(updatedCampaign ? 200 : 404).json({ status: updatedCampaign });
    } catch {
      res.status(500).json({ error: 'Failed to removing agent from campaign' });
    }
  }
);
/**
 * POST /api/campaigns/:campaignId/:status
 * @summary Stop campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @param {string} status.path - status of campaign [new, active, stop, close]
 * @return {boolean} 200 - isStopped
 * @return {string} 400 - bad request
 * @return {string} 401 - unauthorized
 * @return {string} 500 - server error
 */
router.post(
  '/:campaignId/:status',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId, status } = req.params;
    const validStatus = mapStatusByRequestToCampaignStatus(
      status.toLowerCase()
    );
    if (validStatus === null) {
      res.status(400).json('Invalid status!');
      return;
    }
    try {
      const isStoppedCampaign = await changeCampaignStatus(
        campaignId,
        campaignStatus[validStatus]
      );
      if (isStoppedCampaign) {
        res.json(isStoppedCampaign);
      } else {
        res.status(400).json('Invalid data!');
      }
    } catch (error) {
      res.status(500).json({ error: 'Something went wrong!' });
    }
  }
);
/**
 * @typedef {object} FacebookLeadResponse
 * @property {string} facebookAdName - Name of the Facebook advertisement
 * @property {string} facebookAdId - ID of the Facebook advertisement
 * @property {string} facebookAdDescription - Description of the Facebook advertisement
 * @property {string} facebookFormLeadId - ID of the Facebook lead generation form
 * @property {string} campaignName - Name of the campaign associated with the ad
 * @property {string} campaignId - ID of the campaign
 * @property {number} leadCount - Number of leads generated
 */
/**
 * GET /api/campaigns/facebookLeads/me
 * @summary Retrieve Facebook leads associated with the current user
 * @tags Campaign
 * @return {Array.<FacebookLeadResponse>} 200 - List of Facebook leads
 * @return {string} 400 - Bad request
 * @return {string} 401 - Unauthorized
 * @return {string} 500 - Server error
 *
 * @example response - 200 - Example success response
 * [
 *   {
 *     "facebookAdName": "Promoting lead generation: UserTest",
 *     "facebookAdId": "6667001121328",
 *     "facebookAdDescription": "Welcome to Astreaux! \nAutomate your ad responses and boost sales with our AI assistant. Available 24/7 on SMS, Facebook, Instagram, and WhatsApp, Astreaux increases conversions, saves time, and personalizes interactions. Transform your sales today!",
 *     "facebookFormLeadId": "1049911596581677",
 *     "campaignName": "DevMaxUp",
 *     "campaignId": "5cb17810-3eb2-11ef-b197-352c4205134d",
 *     "leadCount": 2
 *   }
 * ]
 */
router.get(
  '/facebookLeads/me',
  passport.authenticate('jwt'),
  async (req, res) => {
    const userId = req.user.id;
    const leadsByUserId = await getFacebookLeadsByUserId(userId);
    res.json(leadsByUserId);
  }
);
module.exports = router;
