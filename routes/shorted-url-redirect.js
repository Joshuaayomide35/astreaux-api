const router = require('express').Router();
const {
  incrementShortedUrlClicks,
} = require('../services/url-shortify-service');

router.get('/:token', async (req, res) => {
  const { token } = req.params;
  const shortenedUrl = await incrementShortedUrlClicks(token);
  if (!shortenedUrl) {
    return res.status(404).json({ error: 'URL not found' });
  }
  res.redirect(shortenedUrl.originalURL);
});

module.exports = router;
