const router = require('express').Router();
const { processNewMessage } = require('../services/messages-service');
const { platformList } = require('../utill/const');
const logger = require('../config/logger');
const {
  FACEBOOK_VERIFY_TOKEN,
  INSTAGRAM_VERIFY_TOKEN,
} = require('../config/constants');
const { handleMetaWebhook } = require('../services/facebook/facebook-service');
/*
{
  "ToCountry": "US",
  "ToState": "SC",
  "SmsMessageSid": "SMa825690afca12b79d6f6c111c7ca87be",
  "NumMedia": "0",
  "ToCity": "",
  "FromZip": "",
  "SmsSid": "SMa825690afca12b79d6f6c111c7ca87be",
  "FromState": "",
  "SmsStatus": "received",
  "FromCity": "",
  "Body": "Test",
  "FromCountry": "UA",
  "To": "+18542095538",
  "MessagingServiceSid": "*****",
  "ToZip": "",
  "NumSegments": "1",
  "MessageSid": "*****",
  "AccountSid": "*****",
  "From": "+380931806738",
  "ApiVersion": "2010-04-01"
}
* */
router.post('/twilio', async (req, res) => {
  logger.info(JSON.stringify(req.body, null, 2));
  const fromNumber =
    req.body.From === '*****' ? '*****' : req.body.From;
  const toNumber = req.body.To;
  const incomingMessage = req.body.Body;
  await processNewMessage(
    platformList.SMS,
    {
      fromNumber,
      toNumber,
      incomingMessage,
    },
    req.io
  );
  res.json('OK');
});

// Verification for Facebook and Instagram Webhooks
router.get('/facebook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (
    mode &&
    token &&
    mode === 'subscribe' &&
    token === FACEBOOK_VERIFY_TOKEN
  ) {
    logger.info('Facebook webhook verify!');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});
router.get('/instagram', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (
    mode &&
    token &&
    mode === 'subscribe' &&
    token === INSTAGRAM_VERIFY_TOKEN
  ) {
    logger.info('Instagram webhook verify!');
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

router.post(['/facebook', '/instagram'], handleMetaWebhook);

module.exports = router;
