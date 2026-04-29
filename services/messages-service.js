const { isString, isObject } = require('lodash');
const {
  emailPattern,
  messageSenderList,
  platformList,
  responseTypeList,
  campaignStatus,
  featuresPlanNames,
} = require('../utill/const');
const {
  Chat,
  Message,
  Lead,
  Campaign,
  CampaignLeads,
  EmailExample,
  User,
  ServiceKey,
  ServiceLead,
  CampaignAttachmentData,
} = require('../models');
const logger = require('../config/logger');
const { requestOpenAiByMessages } = require('./openAI-API');
const { sendSms } = require('./delivery/sms/twilio-sms-API');
const { findCustomerAndActiveCampaignByMetaPageId } = require('./user-service');
const featureAccessMiddleware = require('../helpers/featureAccessMiddleware');
const { calculateGPTTokensBySendDate } = require('../utill/util');
const { updateFeatureUsage } = require('../utill/planFeatureUtil');

const saveSentMessage = async (chatId, text, sender, serviceId = null) => {
  const messageOptions = {
    chatId,
    text,
    sender,
    serviceId,
  };
  try {
    await Message.create(messageOptions);
  } catch (e) {
    logger.error(`saveSentMessage Error: ${e}`);
  }
};
const getMessageExamplesByUserId = async (userId) => {
  try {
    const emailExamples = await EmailExample.findAll({
      where: { userId },
    });
    return emailExamples.map((emailExample) => {
      return {
        text: emailExample.emailText,
      };
    });
  } catch (err) {
    logger.error(err);
    return [];
  }
};
const createInitialBotMessageWithRules = (
  lead,
  messageExamples,
  campaign,
  user,
  attachment
) => {
  attachment =
    attachment &&
    (isString(attachment) || (isObject(attachment) && attachment.data))
      ? attachment.data || attachment
      : '';
  console.log({ lead });
  const { firstname, lastname } = lead;
  const {
    productLink,
    tone,
    backgroundInfo: productDescription,
    goals: campaignGoals,
    agent,
  } = campaign;

  const senderInfo = agent
    ? {
        name: agent.name || '',
        title: agent.title || '',
        tone: agent.tone || tone,
        biography: agent.biography || '',
      }
    : {
        name: `${user.firstName || ''} ${user.lastName || ''}` || '',
        title: '',
        tone,
        biography: '',
      };

  return {
    sender: messageSenderList.SYSTEM,
    text: `You are a chatbot representing a seller. Your task is to communicate with the lead using the following information:

- Lead's name: ${firstname} 
- Lead's surname: ${lastname}
- Product link: ${productLink}
- Tone of the conversation: ${senderInfo.tone}
- Product description: ${productDescription}
- Campaign goals: ${JSON.stringify(campaignGoals)}
- Additional Rules for seller: ${JSON.stringify(senderInfo.feedback)}
${senderInfo.biography ? `- Seller biography: ${senderInfo.biography}` : ''}
${senderInfo.title ? `- Seller title: ${senderInfo.title}` : ''}

${attachment ? `Product data: ${attachment}` : ''}

Rules for using file attachment:
- If the attachment contains additional product details, incorporate those into your communication.
- Prioritize attachment content over the predefined product description.

Rules for communication:
1. Personalize your message using the lead's name.
2. Use the writing style observed in the provided email examples.
3. Maintain the specified tone.
4. Provide clear, concise information about the product, incorporating details from the product description and attachment.
5. Align your responses with the campaign goals.
6. Be polite, respectful, and professional.
7. Respond promptly to any questions or concerns.
8. Encourage engagement with the product using the provided link.
9. End your message with 'Text HELP for help, STOP to cancel.' in a new paragraph.
10. Do not mention that you are a bot; write as if you're the person named in the data.
11. Avoid greeting words like 'hi' or 'hello' unless it's the beginning of the conversation or it feels natural in the context.
12. Answer questions accurately, ensuring you understand the essence of the inquiry.

**How to handle questions:**
1. **If the question is about a specific product feature, like speed:**
   - If the information is provided in the product description or attachment, answer it directly.
   - If the information is missing but you have an approximate value
    - If you don't know the information, respond with:
     - "I don't have the specific speed data for this product at the moment. I recommend checking the product details on [product link] for accurate information."
   
2. **If the question is unrelated or too general (e.g., 'What is 2+2?'):**
   - Gently bring the conversation back to the product. Tell some about u can't provide the exact answer. 

3. **If the question is too vague or unclear:**
   - Politely ask the lead to clarify their question. For example:
     - "Could you please clarify your question? I'd love to provide the information you're looking for!"

End your message by identifying yourself as ${senderInfo.name}${
      senderInfo.title ? `, ${senderInfo.title}` : ''
    } and saying goodbye.

Keep your messages concise and ideally under 255 characters.
Do not invent information or use anything not provided in the input.
Change all [product link] like to real product link`,
  };
};

const processMetaChat = async (
  { senderId, pageToken, platform, pageId, text, mid },
  io
) => {
  const { campaign, customer } =
    await findCustomerAndActiveCampaignByMetaPageId(pageId);
  if (!campaign) throw new Error('Invalid or not active campaign!');
  if (!campaign.platforms.includes(platform.toUpperCase())) {
    throw new Error("Campaign doesn't exist needed platform!");
  }
  const customerId = customer.id;
  const canAccessToAbility = await featureAccessMiddleware(
    featuresPlanNames.AI_MESSAGING
  ).checkAccess(null, customer);
  if (!canAccessToAbility) {
    return;
  }
  const { launchTime, endDate, campaignAttachmentData } = campaign;
  const endDateTime = new Date(endDate);
  const [hours, minutes, seconds] = launchTime.split(':').map(Number);
  endDateTime.setHours(hours);
  endDateTime.setMinutes(minutes);
  endDateTime.setSeconds(seconds);
  if (endDateTime <= new Date()) {
    throw new Error('Campaign has ended!');
  }
  let lead = null;
  let chat = await Chat.findOne({
    include: [
      {
        model: Lead,
        include: [
          {
            model: ServiceLead,
            as: 'serviceLeads',
            where: { serviceId: senderId },
            required: true,
          },
        ],
        required: true,
      },
      {
        model: Campaign,
        include: [
          {
            model: ServiceKey,
            as: 'serviceKeys',
            where: { serviceId: pageId },
            required: true,
          },
        ],
        required: true,
      },
    ],
  });
  if (!chat) {
    const userInfo = await require('./facebook/facebook-service').getUserInfo(
      senderId,
      pageToken.key,
      platform
    );
    if (platform === 'facebook') {
      lead = await Lead.create({
        firstname: userInfo.first_name,
        lastname: userInfo.last_name,
        customerId,
      });
    } else if (platform === 'instagram') {
      lead = await Lead.create({
        firstname: userInfo.name,
        lastname: userInfo.username,
        customerId,
      });
    }

    const campaignId = campaign.id;
    const leadId = lead.id;
    await ServiceLead.create({
      leadId,
      serviceId: senderId,
      service: platform.toUpperCase(),
      campaignId,
    });
    await CampaignLeads.create({ campaignId, leadId });
    chat = await Chat.create({
      platform: platform.toUpperCase(),
      leadId,
      campaignId,
    });
  } else {
    lead = chat.Lead;
  }
  const chatId = chat.id;
  await saveSentMessage(chatId, text, messageSenderList.LEAD, mid);
  if (chat.responseType === responseTypeList.BOT) {
    const messageExamples = await getMessageExamplesByUserId(customerId);
    const initialBotMessage = createInitialBotMessageWithRules(
      lead,
      messageExamples,
      campaign,
      customer,
      campaignAttachmentData
    );

    const messages = await Message.findAll({ where: { chatId } });
    const openAiResponse = await requestOpenAiByMessages(
      messages,
      initialBotMessage
    );
    const tokenLength = calculateGPTTokensBySendDate(
      messages,
      initialBotMessage,
      openAiResponse
    );
    await updateFeatureUsage(
      customer,
      featuresPlanNames.AI_MESSAGING,
      tokenLength
    );
    const result = await require('./facebook/facebook-service').sendMetaMessage(
      senderId,
      openAiResponse,
      pageToken.key
    );
    if (result === null) return;
    const messageSendOptions = {
      chatId,
      text: openAiResponse,
      sender: messageSenderList.BOT,
      serviceId: result.message_id,
    };
    await Message.create(messageSendOptions);
  }

  try {
    if (chat) {
      require('./sockets/socketHandler').sendSocketMessagesByChat(chat.id, io);
    }
  } catch (e) {
    logger.error(`Error sending socket messages: ${e}`);
  }
};
const processNewEmail = async (data, key) => {
  const leadEmail = data.from.match(emailPattern)[0];
  const campaignEmail = key.split(':')[0];
  const campaignId = key.split(':')[1];
  const { subject, text } = data;

  const leadsByEmail = await Lead.findAll({ where: { email: leadEmail } });
  const leadsId = leadsByEmail.map((lead) => lead.id);
  const chat = Chat.findOne({ where: { campaignId, leadId: leadsId } });
  const messageOptions = {
    chatId: chat.id,
    text,
    sender: messageSenderList.LEAD,
  };
  await Message.create(messageOptions);
};
const processNewSms = async (data, io) => {
  try {
    const { fromNumber, toNumber, incomingMessage } = data;
    const campaign = await Campaign.findOne({
      where: { phoneId: toNumber, status: campaignStatus.ACTIVE },
      include: [
        {
          model: User,
          as: 'User',
        },
        {
          model: CampaignAttachmentData,
          as: 'campaignAttachmentData',
        },
      ],
    });
    const canAccessToAbility = await featureAccessMiddleware(
      featuresPlanNames.AI_MESSAGING
    ).checkAccess(null, campaign.User);
    if (!canAccessToAbility) {
      return;
    }
    if (!campaign) return;
    const campaignId = campaign.id;
    const campaignLead = await CampaignLeads.findOne({
      where: {
        campaignId,
      },
      include: [
        {
          model: Lead,
          as: 'lead',
          where: {
            phone: fromNumber,
          },
        },
      ],
    });
    const leadId = campaignLead.lead.id;
    const chat = await Chat.findOne({
      where: { campaignId, leadId, platform: platformList.SMS },
    });
    const chatId = chat.id;
    const messageReceiveOptions = {
      chatId,
      text: incomingMessage,
      sender: messageSenderList.LEAD,
    };
    await Message.create(messageReceiveOptions);
    if (chat.responseType === responseTypeList.BOT) {
      const messageExamples = await getMessageExamplesByUserId(
        campaignLead.lead.customerId
      );
      const initialBotMessage = createInitialBotMessageWithRules(
        campaignLead.lead,
        messageExamples,
        campaign,
        campaign.User,
        campaign.campaignAttachmentData
      );

      const messages = await Message.findAll({ where: { chatId } });
      const openAiResponse = await requestOpenAiByMessages(
        messages,
        initialBotMessage
      );
      const tokenLength = calculateGPTTokensBySendDate(
        messages,
        initialBotMessage,
        openAiResponse
      );
      await updateFeatureUsage(
        campaign.User,
        featuresPlanNames.AI_MESSAGING,
        tokenLength
      );
      const result = await sendSms(toNumber, fromNumber, openAiResponse);
      if (result === null) return;
      const messageSendOptions = {
        chatId,
        text: openAiResponse,
        sender: messageSenderList.BOT,
      };
      await Message.create(messageSendOptions);
    }
    try {
      require('./sockets/socketHandler').sendSocketMessagesByChat(chatId, io);
    } catch (e) {
      logger.error(`Error sending socket messages: ${e}`);
    }
  } catch (err) {
    logger.error(`processNewSms Error: ${err}`);
  }
};
const sendMetaMessageByChatIdAndMessage = async (chatId, message, type) => {
  try {
    const chat = await Chat.findOne({
      where: { id: chatId },
      include: [
        { model: Lead, include: 'serviceLeads' },
        { model: Campaign.scope('serviceKeys'), include: 'serviceKeys' },
      ],
    });
    const recipientId = chat?.Lead?.serviceLeads
      ? chat.Lead.serviceLeads[0]?.serviceId
      : null;
    const keyType =
      // eslint-disable-next-line no-nested-ternary
      type === 'ig'
        ? 'inst_business_account'
        : type === 'fb'
        ? 'fb_page'
        : null;
    const serviceKeys = chat.Campaign.serviceKeys.find(
      (key) => key.type === keyType
    );
    if (!serviceKeys || !recipientId || !message)
      throw new Error('Not fount key or recipientId or message');
    return await require('./facebook/facebook-service').sendMetaMessage(
      recipientId,
      message,
      serviceKeys.key
    );
  } catch (err) {
    logger.error(`Error manual sending meta ${type} message: ${err}`);
    return null;
  }
};

const sendFacebookMessageByChatIdAndMessage = async (chatId, message) => {
  return await sendMetaMessageByChatIdAndMessage(chatId, message, 'fb');
};
const sendInstagramMessageByChatIdAndMessage = async (chatId, message) => {
  return await sendMetaMessageByChatIdAndMessage(chatId, message, 'ig');
};
const processMessageFactory = async (type, data, chatId, io) => {
  let result = null;
  switch (type) {
    case platformList.SMS: {
      result = await processNewSms(data, io);
      break;
    }
    case platformList.EMAIL: {
      result = await processNewEmail(data, chatId);
      break;
    }
    case platformList.FACEBOOK: {
      result = await processMetaChat(data, io);
      // result = await processNewFacebookMessage(data, chatId);
      break;
    }
    case platformList.WHATSAPP: {
      throw new Error('NotImplementException!');
      // result = await processNewWhatsAppMessage(data, chatId);
      break;
    }
    case platformList.INSTAGRAM: {
      result = await processMetaChat(data, io);
      break;
    }
    default: {
      throw new Error('MessageTypeNotAllowedException!');
    }
  }
  return result;
};
const processNewMessage = async (type, data, io, chatId = null) => {
  return processMessageFactory(type, data, chatId, io);
};

const sendMessage = async (lead, text, platform, campaign, chatId, sender) => {
  let sendResult = null;
  switch (platform) {
    case platformList.SMS: {
      await sendSms(campaign.phoneId, lead.phone, text);
      break;
    }
    case platformList.EMAIL: {
      throw new Error('NotImplementException!');
      // return await sendFacebookMessage(lead, text);
    }
    case platformList.FACEBOOK: {
      sendResult = await sendFacebookMessageByChatIdAndMessage(chatId, text);
      break;
    }
    case platformList.WHATSAPP: {
      throw new Error('NotImplementException!');
      // return await sendWhatsAppMessage(lead, text);
    }
    case platformList.INSTAGRAM: {
      sendResult = await sendInstagramMessageByChatIdAndMessage(chatId, text);
      break;
    }
    default: {
      throw new Error('NotImplementException!');
    }
  }
  await saveSentMessage(chatId, text, sender, sendResult?.message_id || null);
};

const sendInitMessages = async (campaign, leads = null) => {
  const campaignChats = await Chat.findAll({
    where: { campaignId: campaign.id },
  });
  leads =
    leads || (await Lead.findAll({ where: { customerId: campaign.userId } }));
  const { initialMessage, campaignAttachmentData } = campaign;
  for (let i = 0; i < campaignChats.length; i++) {
    const chat = campaignChats[i];
    console.log({ leads, chat });
    const lead = leads.find((l) => {
      return l.id === chat.leadId;
    });
    if (!lead) continue;
    let text;
    let sender;
    if (initialMessage) {
      text = initialMessage;
      sender = messageSenderList.MANAGER;
    } else {
      const messageExamples = await getMessageExamplesByUserId(campaign.userId);
      const user = await User.findByPk(campaign.userId);
      const initialBotMessage = createInitialBotMessageWithRules(
        lead,
        messageExamples,
        campaign,
        user,
        campaignAttachmentData
      );
      const messages = await Message.findAll({ where: { chatId: chat.id } });
      text = await requestOpenAiByMessages(messages, initialBotMessage);
      sender = messageSenderList.BOT;
    }

    logger.debug(text);
    await sendMessage(
      lead,
      text,
      campaignChats[i].platform,
      campaign,
      chat.id,
      sender
    );
  }
};

const getMessagesByChatId = async (chatId, order = 'ASC', raw = false) => {
  try {
    return Message.findAll({
      where: { chatId },
      order: [['createdAt', order]],
      raw,
    });
  } catch (e) {
    logger.error(`getMessagesByChatId Error: ${e}`);
    return [];
  }
};

const generateInitialMessage = async (
  campaignWithUserAndAgent,
  emailExamples
) => {
  const { agent } = campaignWithUserAndAgent;
  const user = campaignWithUserAndAgent.User;
  let aboutAgentText;
  if (agent) {
    aboutAgentText = `The name you are writing from ${agent.name}, you from ${
      agent.city
    }, ${agent.country}, ${
      agent.biography ? `Your biography: ${agent.biography}` : ''
    }, feedback to you: ${
      agent.feedback
    }, you dont need always use your country and city, use only if u want`;
  } else {
    aboutAgentText = `The name you are writing from ${user.firstName}`;
  }
  const { productLink, tone } = campaignWithUserAndAgent;
  const productDescription = campaignWithUserAndAgent.backgroundInfo;
  const campaignGoals = campaignWithUserAndAgent.goals;
  const rules = {
    sender: messageSenderList.MANAGER,
    text: `You are a chatbot representing a seller. Your task is to communicate with a lead using the given information. You will receive a list of email examples to understand the user's writing style, the name of the person you will be communicating with, a link to the product, the tone of the conversation, name you are writing from, the product description, and the campaign goals to tailor your responses.
    The information you will receive is as follows:
    Email examples: ${JSON.stringify(emailExamples, null, 2)}
    Use the sample messages only to understand the writing style, do not use any information from them!
    Product link: ${JSON.stringify(productLink, null, 2)}
    Tone of the conversation: ${JSON.stringify(tone, null, 2)}
    Product description: ${JSON.stringify(productDescription, null, 2)}
    Campaign goals: ${JSON.stringify(campaignGoals, null, 2)}
    Rules for good communication:
    writing style observed in ${JSON.stringify(emailExamples, null, 2)}.
    Maintain the specified tone (${JSON.stringify(
      tone,
      null,
      2
    )}) throughout the conversation.
    Provide clear and concise information about the product, incorporating details from ${JSON.stringify(
      productDescription,
      null,
      2
    )}.
    Ensure that your responses align with the campaign goals (${JSON.stringify(
      campaignGoals,
      null,
      2
    )}).
    Be polite, respectful, and professional in all interactions.
    Address any questions or concerns promptly and accurately.
    Encourage engagement and follow-up actions related to the product without excessive formatting (${JSON.stringify(
      productLink,
      null,
      2
    )}).
    ${aboutAgentText},
    Using this information and these rules, create personalized and effective communication with the lead.
    Do not indicate anywhere that you are a bot, communicate on behalf of the name you have been given!
    Be sure to use all the information I've provided you with, and don't come up with anything of your own that doesn't apply to the product!
    Link need write without styles, just link, as http://example.com. without any brackets,
    Do not forget to indicate at the end who is writing this and say goodbye
    The message needs to be as short as possible, ideally < 255.
    `,
  };
  const message = await requestOpenAiByMessages([], rules);
  return message;
};

const generateInitialMessageByCampaignId = async (campaignId) => {
  const campaignWithUserAndAgent = await Campaign.findByPk(campaignId, {
    include: ['User', 'agent'],
  });
  const messageExamples = await getMessageExamplesByUserId(
    campaignWithUserAndAgent.userId
  );
  return await generateInitialMessage(
    campaignWithUserAndAgent,
    messageExamples
  );
};
const setIsSeenToMessageByServiceId = async (serviceId, isSeen = true) => {
  try {
    await Message.update({ isSeen }, { where: { serviceId } });
    return true;
  } catch {
    return false;
  }
};
const setIsSeenFacebookByEvent = async (event) => {
  const {
    sender: { id: senderId },
    recipient: { id: recipientId },
  } = event;
  const serviceLead = await ServiceLead.findOne({
    where: {
      serviceId: senderId,
    },
    include: [
      {
        model: Campaign,
        as: 'campaign',
        include: [
          {
            model: ServiceKey,
            as: 'serviceKeys',
            where: {
              serviceId: recipientId,
              type: 'fb_page',
            },
          },
        ],
      },
      {
        model: Lead,
        as: 'lead',
      },
    ],
  });
  if (!serviceLead) {
    return;
  }
  const { campaignId, leadId } = serviceLead;
  const chatesToUpdate = await Chat.findAll({
    where: { campaignId, leadId, platform: 'FACEBOOK' },
  });
  if (chatesToUpdate && chatesToUpdate.length > 0) {
    const chatIds = chatesToUpdate.map((chat) => chat.id);
    await Message.update({ isSeen: true }, { where: { chatId: chatIds } });
  }
};
const setIsSeenInstagramByServiceId = async (serviceId) => {
  return await setIsSeenToMessageByServiceId(serviceId);
};

const updateChatReadStatus = async (chatId) => {
  return await Message.update({ isNew: false }, { where: { chatId } });
};

module.exports = {
  processNewMessage,
  sendInitMessages,
  sendMessage,
  getMessagesByChatId,
  saveSentMessage,
  generateInitialMessageByCampaignId,
  getMessageExamplesByUserId,
  createInitialBotMessageWithRules,
  setIsSeenToMessageByServiceId,
  setIsSeenFacebookByEvent,
  setIsSeenInstagramByServiceId,
  updateChatReadStatus,
};
