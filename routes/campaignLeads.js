const passport = require('passport');
const router = require('express').Router();
const {
  getCampaignLeadsByCampaignId,
  createCampaignLeadsByCampaignId,
  addCampaignLeadsByCampaignId,
  deleteCampaignLeadByCampaignIdAndLeadId,
  updateCampaignLeads,
} = require('../services/campaign-leads-service');

/**
 * GET /api/campaigns/leads/:campaignId
 * @summary Get all leads from campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @return {Array<Lead>} 200 - List of leads
 */
router.get('/:campaignId', passport.authenticate('jwt'), async (req, res) => {
  const { campaignId } = req.params;
  const leads = await getCampaignLeadsByCampaignId(campaignId);
  res.json(leads);
});

/**
 * POST /api/campaigns/leads/:campaignId/create
 * @summary Create new lead and add to campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @param {Lead} request.body.required - Lead registration data
 * @return {Lead} 200 - Created lead
 */
router.post(
  '/:campaignId/create',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId } = req.params;
    const userId = req.user.id;
    const data = req.body;
    const lead = await createCampaignLeadsByCampaignId(
      campaignId,
      data,
      userId
    );
    res.json(lead);
  }
);

/**
 * POST /api/campaigns/leads/:campaignId/add
 * @summary Add exist lead and add to campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @param {Array<String>} request.body.required - Ids of exist leads
 * @return {Array<Lead>} 200 - Added leads
 */
router.post(
  '/:campaignId/add',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId } = req.params;
    const leadIds = req.body;
    const leads = await addCampaignLeadsByCampaignId(campaignId, leadIds);
    res.json(leads);
  }
);

/**
 * DELETE /api/campaigns/leads/:campaignId/leads/:leadId
 * @summary Delete exist lead from campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @param {string} leadId.path - Id of lead
 * @return {boolean} 200 - is deleted
 */
router.delete(
  '/:campaignId/leads/:leadId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { campaignId, leadId } = req.params;
    const isDeleted = await deleteCampaignLeadByCampaignIdAndLeadId(
      campaignId,
      leadId
    );
    res.json(isDeleted);
  }
);
/**
 * PATCH /api/campaigns/leads/:campaignId
 * @summary Update leads in campaign
 * @tags Campaign
 * @param  {Array<string>} leadIds.body.required - Array of lead ids to update
 * @param {string} campaignId.path - Id of campaign
 * @return {boolean} 200 - Result of update
 */
router.patch('/:campaignId', passport.authenticate('jwt'), async (req, res) => {
  const leadIds = req.body;
  const { campaignId } = req.params;
  const campaignLeads = await updateCampaignLeads(campaignId, leadIds);
  res.json(campaignLeads);
});
module.exports = router;
