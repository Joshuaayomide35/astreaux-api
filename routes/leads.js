const passport = require('passport');
const { isUUID } = require('validator');
const router = require('express').Router();
const { getLeadWithTagByCustomerId } = require('../services/tag-service');
const { deleteLeadById } = require('../services/lead-service');

router.get('/:customerId', passport.authenticate('jwt'), async (req, res) => {
  const { customerId } = req.params;
  if (!isUUID(customerId)) {
    return res.status(400).json({ error: 'Invalid userId format' });
  }
  try {
    const leads = await getLeadWithTagByCustomerId(customerId);
    res.json(leads);
  } catch (error) {
    res.status(500).json({ error: 'Server error!' });
  }
});
router.delete('/:leadId', passport.authenticate('jwt'), async (req, res) => {
  const { leadId } = req.params;
  if (!isUUID(leadId)) {
    return res.status(400).json({ error: 'Invalid leadId format' });
  }
  try {
    const isDeleted = await deleteLeadById(leadId);
    res.json(isDeleted);
  } catch (error) {
    res.status(500).json({ error: 'Server error!' });
  }
});
module.exports = router;
