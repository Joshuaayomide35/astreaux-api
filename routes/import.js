const fs = require('fs');
const passport = require('passport');
const router = require('express').Router();
const { isUUID } = require('validator');
const { importLeadsFromFile } = require('../services/import-service');
const upload = require('../services/upload-file-service');
const { readCSVFile } = require('../services/csv-service');
const {
  exchangeHubspotCodeForToken,
  importLeadsFromHubSpot,
} = require('../services/hubspot-service');
const logger = require('../config/logger');
const ImportService = require('../services/importService');
const {
  addOrUpdateCampaignAttachmentDataToCampaign,
} = require('../services/campaign-attachment-data-service');
const {
  MAX_LENGTH_ATTACHMENT_FILE_TEXT_SYMBOLS,
  MAX_ATTACHMENT_FILE_SIZE_MB,
} = require('../config/constants');
const { validateFile } = require('../utill/validator');

router.post('/hubspot', passport.authenticate('jwt'), async (req, res) => {
  const { code, user } = req.body;
  const token = await exchangeHubspotCodeForToken(code, true);
  try {
    await importLeadsFromHubSpot(token, user);
    res.status(200).json({ status: 'OK' });
  } catch (err) {
    res.status(500).json({ status: 'Failed' });
  }
});
router.post(
  '/file',
  passport.authenticate('jwt'),
  upload.single('import'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).send('No file uploaded');
      }
      const filePath = req.file.path;
      const data = await readCSVFile(filePath);
      fs.rmSync(filePath);
      await importLeadsFromFile(req.user.id, data);
      res.json(data);
    } catch (err) {
      logger.error(`Error processing CSV: ${err}`);
      res.status(500).send('Error processing CSV');
    }
  }
);
router.post(
  '/campaigns/:campaignId/data/',
  passport.authenticate('jwt'),
  upload.single('import'),
  async (req, res) => {
    try {
      const { file } = req;
      const { campaignId } = req.params;
      if (!campaignId || !isUUID(campaignId))
        return res.status(400).json({
          message: 'Campaign ID is required and should be a valid UUID',
        });

      validateFile(file, MAX_ATTACHMENT_FILE_SIZE_MB);

      const extractedText = await ImportService.processFile(
        file,
        MAX_LENGTH_ATTACHMENT_FILE_TEXT_SYMBOLS
      );

      const isAdded = await addOrUpdateCampaignAttachmentDataToCampaign(
        campaignId,
        extractedText
      );

      res.status(isAdded ? 200 : 400).json({
        message: isAdded
          ? `Added text (${extractedText.length} symbols) to ${campaignId} campaign`
          : 'Failed',
      });
    } catch (err) {
      logger.error(`Error processing file: ${err.message}`);
      res.status(400).json({ message: err.message });
    }
  }
);

router.post(
  '/data/validation',
  passport.authenticate('jwt'),
  upload.single('import'),
  async (req, res) => {
    try {
      const maxSizeMb = MAX_ATTACHMENT_FILE_SIZE_MB;
      const { file } = req;

      validateFile(file, maxSizeMb);

      res.json({
        message: `Text is valid (${file.originalname
          .split('.')
          .pop()
          .toLowerCase()} type)`,
      });
    } catch (err) {
      logger.error(`Error processing file: ${err.message}`);
      res.status(400).json({ message: err.message });
    }
  }
);
module.exports = router;
