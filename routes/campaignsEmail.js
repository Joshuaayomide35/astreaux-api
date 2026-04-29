const passport = require('passport');
const router = require('express').Router();
const {
  getCampaignEmailsByCampaign,
  addCampaignEmailToCampaign,
  deleteCampaignEmailById,
  setPrimaryCampaignEmailByCampaignIdAndEmailId,
} = require('../services/campaign-email-service');

/**
 * GET /api/campaigns/emails/:campaignId
 * @summary Get all email from campaign
 * @tags Campaign
 * @param {string} campaignId.path - Id of campaign
 * @return {Array<CampaignEmail>} 200 - List of campaign emails
 */
router.get('/:campaignId', passport.authenticate('jwt'), async (req, res) => {
  const { campaignId } = req.params;
  const emails = await getCampaignEmailsByCampaign(campaignId);
  res.json(emails);
});

/**
 * POST /api/campaigns/emails
 * @summary Add email to campaign
 * @tags Campaign
 * @param {CampaignEmail} request.body - Id of campaign
 * @return {CampaignEmail} 200 - Campaign email
 */
router.post('/', passport.authenticate('jwt'), async (req, res) => {
  const { type, email, password, campaignId, isPrimary } = req.body;
  const emails = await addCampaignEmailToCampaign(
    type,
    email,
    password,
    campaignId,
    isPrimary
  );
  res.json(emails);
});

/**
 * POST /api/campaigns/emails/primary
 * @summary Set primary email by campaign
 * @tags Campaign
 * @param {string} id.path - Id of email
 * @return {boolean} 200 - is deleted
 */
router.post('/', passport.authenticate('jwt'), async (req, res) => {
  const { campaignId, id } = req.body;
  const isUpdated = await setPrimaryCampaignEmailByCampaignIdAndEmailId(
    campaignId,
    id
  );
  res.json(isUpdated);
});

/**
 * DELETE /api/campaigns/emails/:id
 * @summary Delete email from campaign
 * @tags Campaign
 * @param {string} id.path - Id of email
 * @return {boolean} 200 - is deleted
 */
router.delete('/:id', passport.authenticate('jwt'), async (req, res) => {
  const { id } = req.params;
  const isDeleted = await deleteCampaignEmailById(id);
  res.json(isDeleted);
});
module.exports = router;
