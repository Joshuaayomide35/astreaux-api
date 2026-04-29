const { request } = require('../services/openAI-API');
const router = require('express').Router();

router.post('/', async (req, res) => {
  const { userId, leadId, campaignId, message } = req.body;
  res.json(await request(userId, leadId, campaignId, message));
});

module.exports = router;
