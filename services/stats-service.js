const { Op } = require('sequelize');
const moment = require('moment');
const { sum } = require('lodash');
const { Chat, Message, Campaign, Lead } = require('../models');
const { messageSenderList, platformList } = require('../utill/const');
const { exportObject, simplifyObject } = require('./exportService');
const { getUserMetaAdStats } = require('./facebook/facebook-service');
const { getFeatureStatsByFeatureByNames } = require('./feature-usage-service');
const {
  getCalendlyAccessKeyByUserId,
  getCalendlyScheduledEvents,
} = require('./calendly-service');
const {
  getShortenUrlWithClicksByUserIdAndDateRangeClicks,
} = require('./url-shortify-service');

const groupConversationData = (list, type, startDate, endDate, meetData) => {
  const getGroupKey = (date) => {
    const d = new Date(date);
    switch (type) {
      case 'minute':
        return d.toISOString().slice(0, 16);
      case 'hour':
        return d.toISOString().slice(0, 13);
      case 'day':
        return d.toISOString().slice(0, 10);
      case 'week': {
        const dayOfWeek = d.getDay();
        const startOfWeek = new Date(d);
        const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        startOfWeek.setDate(d.getDate() + diff);
        return startOfWeek.toISOString().slice(0, 10);
      }
      case 'month':
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
          2,
          '0'
        )}`;
      case 'year':
        return `${d.getFullYear()}`;
      default:
        throw new Error(
          "Invalid grouping type. Use 'minute', 'hour', 'day', 'week', 'month', or 'year'."
        );
    }
  };

  const getNextDate = (date, type) => {
    const d = new Date(date);
    switch (type) {
      case 'minute':
        d.setMinutes(d.getMinutes() + 1);
        break;
      case 'hour':
        d.setHours(d.getHours() + 1);
        break;
      case 'day':
        d.setDate(d.getDate() + 1);
        break;
      case 'week':
        d.setDate(d.getDate() + 7);
        break;
      case 'month':
        d.setMonth(d.getMonth() + 1);
        break;
      case 'year':
        d.setFullYear(d.getFullYear() + 1);
        break;
    }
    return d;
  };

  const getAllDateKeys = () => {
    const keys = [];
    let currentDate = new Date(startDate);
    const end = new Date(endDate);
    while (currentDate <= end) {
      keys.push(getGroupKey(currentDate));
      currentDate = getNextDate(currentDate, type);
    }
    return keys;
  };

  const meetCountsByKey = meetData.reduce((acc, meet) => {
    const key = getGroupKey(meet.created_at);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const initialData = getAllDateKeys().reduce((acc, key) => {
    acc[key] = {
      date: key,
      newLeads: 0,
      messageSent: 0,
      replies: 0,
      conversation: 0,
      meetingBooked: meetCountsByKey[key] || 0,
    };
    return acc;
  }, {});

  const groupedData = list.reduce((acc, entry) => {
    const groupKey = getGroupKey(entry.date);
    if (
      groupKey >= getGroupKey(startDate) &&
      groupKey <= getGroupKey(endDate)
    ) {
      if (!acc[groupKey]) {
        acc[groupKey] = {
          date: groupKey,
          newLeads: 0,
          messageSent: 0,
          replies: 0,
          conversation: 0,
          meetingBooked: meetCountsByKey[groupKey] || 0,
        };
      }

      acc[groupKey].newLeads += entry.newLeads;
      acc[groupKey].messageSent += entry.messageSent;
      acc[groupKey].replies += entry.replies;
      acc[groupKey].conversation += entry.conversation;
      acc[groupKey].meetingBooked += entry.meetingBooked;
    }
    return acc;
  }, initialData);

  return Object.values(groupedData);
};

const getConversationStatsGraphDataByDateRange = (
  chats,
  type,
  startDate,
  endDate,
  meetData
) => {
  const result = [];
  const statsMap = new Map();

  chats.forEach((chat) => {
    const chatDate = new Date(chat.createdAt).toISOString();
    if (
      new Date(chatDate) >= new Date(startDate) &&
      new Date(chatDate) < new Date(endDate)
    ) {
      const currentStats = statsMap.get(chatDate) || {
        date: new Date(chatDate).toISOString(),
        newLeads: 0,
        messageSent: 0,
        replies: 0,
        conversation: 0,
        meetingBooked: 0,
      };
      currentStats.conversation += 1;
      currentStats.newLeads += 1;
      statsMap.set(chatDate, currentStats);
    }
    chat.Messages.forEach((message) => {
      const messageDate = new Date(message.createdAt).toISOString();
      if (
        new Date(messageDate) < new Date(startDate) ||
        new Date(messageDate) >= new Date(endDate)
      )
        return;

      const currentStats = statsMap.get(messageDate) || {
        date: new Date(messageDate).toISOString(),
        newLeads: 0,
        messageSent: 0,
        replies: 0,
        conversation: 0,
        meetingBooked: 0,
      };

      if (
        message.sender === messageSenderList.MANAGER ||
        message.sender === messageSenderList.BOT
      ) {
        currentStats.messageSent += 1;
      }

      if (message.sender === messageSenderList.LEAD) {
        currentStats.replies += 1;
      }

      statsMap.set(messageDate, currentStats);
    });
  });

  Array.from(statsMap.values()).forEach((stat) => {
    result.push(stat);
  });

  result.sort((a, b) => new Date(a.date) - new Date(b.date));

  return groupConversationData(result, type, startDate, endDate, meetData);
};
const getConversationPreviousStats = async (userId, dateRange) => {
  const realStart = new Date(dateRange.start);
  const prevStart =
    realStart.getTime() -
    new Date(dateRange.end).getTime() -
    realStart.getTime();
  const prevEnd = realStart;

  const campaigns = await Campaign.findAll({ where: { userId } });

  const chats = await Chat.findAll({
    where: { campaignId: campaigns.map((campaign) => campaign.id) },
    include: [
      {
        model: Message,
        where: {
          createdAt: {
            [Op.lte]: prevEnd,
            [Op.gte]: prevStart,
          },
        },
      },
    ],
  });

  const previousStats = {
    meta: {
      messageSent: 0,
      messageOpened: 0,
      messagesReplyCount: 0,
      leadCount: 0,
      replyAtLeastOneMessage: 0,
    },
    sms: {
      messageSent: 0,
      messagesReplyCount: 0,
      leadCount: 0,
      replyAtLeastOneMessage: 0,
    },
  };

  chats.forEach((chat) => {
    const isSMS = chat.platform === platformList.SMS;
    const messageSent = chat.Messages.filter(
      (msg) =>
        msg.sender === messageSenderList.MANAGER ||
        msg.sender === messageSenderList.BOT
    ).length;

    if (isSMS) {
      previousStats.sms.leadCount++;
      previousStats.sms.messageSent += messageSent;
      previousStats.sms.messagesReplyCount += chat.Messages.filter(
        (msg) => msg.sender === messageSenderList.LEAD
      ).length;
      previousStats.sms.replyAtLeastOneMessage += chat.Messages.some(
        (msg) => msg.sender === messageSenderList.LEAD
      )
        ? 1
        : 0;
    } else {
      previousStats.meta.leadCount++;
      previousStats.meta.messageSent += messageSent;
      previousStats.meta.messageOpened += chat.Messages.filter(
        (msg) => msg.isSeen
      ).length;
      previousStats.meta.messagesReplyCount += chat.Messages.filter(
        (msg) => msg.sender === messageSenderList.LEAD
      ).length;
      previousStats.meta.replyAtLeastOneMessage += chat.Messages.some(
        (msg) => msg.sender === messageSenderList.LEAD
      )
        ? 1
        : 0;
    }
  });

  return previousStats;
};
const calculateChangeRate = (current, previous) => {
  if (previous === 0) return 0;
  return parseFloat((((current - previous) / previous) * 100).toFixed(2));
};

const getConversationStatsByUserAndDateRange = async (
  userId,
  dateRange = { start: new Date('2024-10-01'), end: new Date() },
  periodType = 'day',
  meetData = []
) => {
  if (dateRange.start > dateRange.end) {
    dateRange = { start: new Date('2024-10-01'), end: new Date() };
  }
  const previousStats = await getConversationPreviousStats(userId, dateRange);

  const { start, end: tmpEnd } = dateRange;
  const end = new Date(tmpEnd.setDate(tmpEnd.getDate() + 1));
  const campaigns = await Campaign.findAll({ where: { userId } });
  const [totalLeads, leads] = await Promise.all([
    Lead.count({ where: { customerId: userId } }),
    Lead.count({
      where: {
        customerId: userId,
        createdAt: {
          [Op.lte]: end,
          [Op.gte]: start,
        },
      },
    }),
  ]);

  const chats = await Chat.findAll({
    where: { campaignId: campaigns.map((campaign) => campaign.id) },
    include: [
      {
        model: Message,
        where: {
          createdAt: {
            [Op.lte]: end,
            [Op.gte]: start,
          },
        },
      },
    ],
  });

  const conversationStarted = chats.filter(
    (chat) => chat.createdAt >= start
  ).length;
  const replies = chats.filter((chat) =>
    chat.Messages.some((msg) => msg.sender === messageSenderList.LEAD)
  ).length;

  const stats = {
    meta: {
      messageSent: 0,
      messageOpened: 0,
      messagesReplyCount: 0,
      leadCount: 0,
      replyAtLeastOneMessage: 0,
    },
    sms: {
      messageSent: 0,
      messagesReplyCount: 0,
      leadCount: 0,
      replyAtLeastOneMessage: 0,
    },
  };

  chats.forEach((chat) => {
    const isSMS = chat.platform === platformList.SMS;
    const messageSent = chat.Messages.filter(
      (msg) =>
        msg.sender === messageSenderList.MANAGER ||
        msg.sender === messageSenderList.BOT
    ).length;

    if (isSMS) {
      stats.sms.leadCount++;
      stats.sms.messageSent += messageSent;
      stats.sms.messagesReplyCount += chat.Messages.filter(
        (msg) => msg.sender === messageSenderList.LEAD
      ).length;
      stats.sms.replyAtLeastOneMessage += chat.Messages.some(
        (msg) => msg.sender === messageSenderList.LEAD
      )
        ? 1
        : 0;
    } else {
      stats.meta.leadCount++;
      stats.meta.messageSent += messageSent;
      stats.meta.messageOpened += chat.Messages.filter(
        (msg) => msg.isSeen
      ).length;
      stats.meta.messagesReplyCount += chat.Messages.filter(
        (msg) => msg.sender === messageSenderList.LEAD
      ).length;
      stats.meta.replyAtLeastOneMessage += chat.Messages.some(
        (msg) => msg.sender === messageSenderList.LEAD
      )
        ? 1
        : 0;
    }
  });

  const meta = {
    messageSent: {
      value: stats.meta.messageSent,
      prevValue: previousStats.meta.messageSent,
      changeRate: calculateChangeRate(
        stats.meta.messageSent,
        previousStats.meta.messageSent
      ),
    },
    messageOpened: {
      value: stats.meta.messageOpened,
      prevValue: previousStats.meta.messageOpened,
      changeRate: calculateChangeRate(
        stats.meta.messageOpened,
        previousStats.meta.messageOpened
      ),
    },
    messagesReplyCount: {
      value: stats.meta.messagesReplyCount,
      prevValue: previousStats.meta.messagesReplyCount,
      changeRate: calculateChangeRate(
        stats.meta.messagesReplyCount,
        previousStats.meta.messagesReplyCount
      ),
    },
    leadCount: {
      value: stats.meta.leadCount,
      prevValue: previousStats.meta.leadCount,
      changeRate: calculateChangeRate(
        stats.meta.leadCount,
        previousStats.meta.leadCount
      ),
    },
    replyAtLeastOneMessage: {
      value: stats.meta.replyAtLeastOneMessage,
      prevValue: previousStats.meta.replyAtLeastOneMessage,
      changeRate: calculateChangeRate(
        stats.meta.replyAtLeastOneMessage,
        previousStats.meta.replyAtLeastOneMessage
      ),
    },
    messageReplyRate: parseFloat(
      (
        (stats.meta.messagesReplyCount / stats.meta.messageSent) * 100 || 0
      ).toFixed(2)
    ),
    conversationRate: parseFloat(
      (
        (stats.meta.replyAtLeastOneMessage / stats.meta.leadCount) * 100 || 0
      ).toFixed(2)
    ),
  };

  const sms = {
    messageSent: {
      value: stats.sms.messageSent,
      prevValue: previousStats.sms.messageSent,
      changeRate: calculateChangeRate(
        stats.sms.messageSent,
        previousStats.sms.messageSent
      ),
    },
    messagesReplyCount: {
      value: stats.sms.messagesReplyCount,
      prevValue: previousStats.sms.messagesReplyCount,
      changeRate: calculateChangeRate(
        stats.sms.messagesReplyCount,
        previousStats.sms.messagesReplyCount
      ),
    },
    leadCount: {
      value: stats.sms.leadCount,
      prevValue: previousStats.sms.leadCount,
      changeRate: calculateChangeRate(
        stats.sms.leadCount,
        previousStats.sms.leadCount
      ),
    },
    replyAtLeastOneMessage: {
      value: stats.sms.replyAtLeastOneMessage,
      prevValue: previousStats.sms.replyAtLeastOneMessage,
      changeRate: calculateChangeRate(
        stats.sms.replyAtLeastOneMessage,
        previousStats.sms.replyAtLeastOneMessage
      ),
    },
    messageReplyRate: parseFloat(
      (
        (stats.sms.messagesReplyCount / stats.sms.messageSent) * 100 || 0
      ).toFixed(2)
    ),
    conversationRate: parseFloat(
      (
        (stats.sms.replyAtLeastOneMessage / stats.sms.leadCount) * 100 || 0
      ).toFixed(2)
    ),
  };

  const astreaux = { totalLeads };
  const services = { meta, sms, astreaux };
  const graphData = getConversationStatsGraphDataByDateRange(
    chats,
    periodType,
    start,
    end,
    meetData
  );
  return {
    replies,
    conversationStarted,
    leads,
    services,
    graphData,
  };
};
const getCampaignsByUserId = async (userId) => {
  return await Campaign.findAll({ where: { userId } });
};

const getChatsByCampaignIds = async (campaignIds) => {
  return await Chat.findAll({ where: { campaignId: campaignIds } });
};

const getMessagesByChatIdsAndDateRange = async (
  chatIds,
  startDate,
  endDate
) => {
  return await Message.findAll({
    where: {
      chatId: {
        [Op.in]: chatIds,
      },
      createdAt: {
        [Op.between]: [startDate, endDate],
      },
    },
  });
};

const formatDates = (date, group) => {
  switch (group) {
    case 'month':
      return moment(date).format('YYYY-MM');
    case 'year':
      return moment(date).format('YYYY');
    case 'day':
    default:
      return moment(date).format('YYYY-MM-DD');
  }
};

const buildResult = (messages, group, startDate, endDate) => {
  const dateToChatsMap = new Map();

  messages.forEach((message) => {
    const date = formatDates(message.createdAt, group);

    if (!dateToChatsMap.has(date)) {
      dateToChatsMap.set(date, new Set());
    }
    dateToChatsMap.get(date).add(message.chatId);
  });

  const result = [];
  const currentDate = moment(startDate);
  const endDateMoment = moment(endDate);

  while (currentDate.isSameOrBefore(endDateMoment)) {
    const date = formatDates(currentDate, group);
    const conversationalLeads = dateToChatsMap.has(date)
      ? dateToChatsMap.get(date).size
      : 0;
    result.push({ date, conversationalLeads });

    switch (group) {
      case 'month':
        currentDate.add(1, 'month').startOf('month');
        break;
      case 'year':
        currentDate.add(1, 'year').startOf('year');
        break;
      case 'day':
      default:
        currentDate.add(1, 'day');
    }
  }

  return result;
};

const getConversationalLeadsByUserIdAndDateRange = async (
  userId,
  startDate,
  endDate,
  group = 'day'
) => {
  const campaigns = await getCampaignsByUserId(userId);
  const campaignIds = campaigns.map((campaign) => campaign.id);

  const chats = await getChatsByCampaignIds(campaignIds);
  const chatIds = chats.map((chat) => chat.id);

  let formattedStartDate;
  let formattedEndDate;
  switch (group) {
    case 'month':
      formattedStartDate = moment(startDate, 'YYYY-MM')
        .startOf('month')
        .toDate();
      formattedEndDate = moment(endDate, 'YYYY-MM').endOf('month').toDate();
      break;
    case 'year':
      formattedStartDate = moment(startDate, 'YYYY').startOf('year').toDate();
      formattedEndDate = moment(endDate, 'YYYY').endOf('year').toDate();
      break;
    case 'day':
    default:
      formattedStartDate = moment(startDate, 'YYYY-MM-DD')
        .startOf('day')
        .toDate();
      formattedEndDate = moment(endDate, 'YYYY-MM-DD').endOf('day').toDate();
  }

  const messages = await getMessagesByChatIdsAndDateRange(
    chatIds,
    formattedStartDate,
    formattedEndDate
  );

  return buildResult(messages, group, formattedStartDate, formattedEndDate);
};

const exportCampaignConversationsByCampaignIdStats = async (
  campaignId,
  type,
  startDate,
  endDate
) => {
  const chats = await Chat.findAll({
    where: { campaignId },
    include: [
      Lead,
      {
        model: Message,
        where: {
          createdAt: {
            [Op.lte]: new Date(endDate),
            [Op.gte]: new Date(startDate),
          },
        },
      },
    ],
  });
  const stats = chats.map((chat) => {
    const messagesToLead = chat.Messages.filter(
      (m) => m.sender === messageSenderList.LEAD
    ).length;
    const messagesAll = chat.Messages.length;
    const messagesFromLead = messagesAll - messagesToLead;
    const {
      id,
      city,
      email,
      firstname,
      lastname,
      company,
      phone,
      jobtitle,
      state,
      facebook,
      instagram,
      createdAt,
      isClosed,
    } = chat.Lead;
    return {
      leadId: id,
      city,
      email,
      firstname,
      lastname,
      company,
      phone: `'${phone}'`,
      jobtitle,
      state,
      facebook,
      instagram,
      added: createdAt,
      messagesToLead,
      messagesFromLead,
      messagesAll,
      isClosed: !!isClosed,
    };
  });
  return exportObject(stats, type);
};

const getCalendlyEventsByDateRangeAndUserId = async (dateRange, userId) => {
  const accessToken = await getCalendlyAccessKeyByUserId(userId);
  const events = await getCalendlyScheduledEvents(accessToken, null);

  const startDate = new Date(dateRange.start);
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(dateRange.end);
  endDate.setHours(23, 59, 59, 999);

  return events.filter((event) => {
    const eventCreateDate = new Date(event.created_at);
    return eventCreateDate >= startDate && eventCreateDate <= endDate;
  });
};
const getDashboardStatsByUserId = async (
  userId,
  dateRange = { start: new Date('2024-10-01'), end: new Date() },
  type = 'day'
) => {
  if (dateRange.start > dateRange.end) {
    dateRange = { start: new Date('2024-10-01'), end: new Date() };
  }
  const { start, end: tmpEnd } = dateRange;
  const end = new Date(tmpEnd.setDate(tmpEnd.getDate() + 1));
  const campaigns = await Campaign.findAll({ where: { userId } });
  const dateMonthBefore = new Date(start).setDate(start.getDate() - 30);
  const [totalLeads, leads, chats, chatsMonthBefore] = await Promise.all([
    Lead.count({ where: { customerId: userId } }),
    Lead.count({
      where: {
        customerId: userId,
        createdAt: {
          [Op.lte]: end,
          [Op.gte]: start,
        },
      },
    }),
    Chat.findAll({
      where: { campaignId: campaigns.map((campaign) => campaign.id) },
      include: [
        {
          model: Message,
          where: {
            createdAt: {
              [Op.lte]: end,
              [Op.gte]: start,
            },
          },
        },
      ],
    }),
    await Chat.findAll({
      where: { campaignId: campaigns.map((campaign) => campaign.id) },
      include: [
        {
          model: Message,
          where: {
            createdAt: {
              [Op.lte]: new Date(start), // TODO: test with +1 or no
              [Op.gte]: dateMonthBefore,
            },
          },
        },
      ],
    }),
  ]);
  const meetData = await getCalendlyEventsByDateRangeAndUserId(
    dateRange,
    userId
  );
  const meetDataMonthBefore = await getCalendlyEventsByDateRangeAndUserId(
    {
      start: dateMonthBefore,
      end: dateRange.start,
    },
    userId
  );

  const conversationStartedActual = chats.filter(
    (chat) => chat.createdAt >= start
  ).length;
  const conversationStarted30DaysBefore = chatsMonthBefore.filter(
    (chat) => chat.createdAt >= start
  ).length;
  const repliesActual = chats.filter((chat) =>
    chat.Messages.some((msg) => msg.sender === messageSenderList.LEAD)
  ).length;
  const replies30DaysBefore = chatsMonthBefore.filter((chat) =>
    chat.Messages.some((msg) => msg.sender === messageSenderList.LEAD)
  ).length;
  const conversation = {
    value: conversationStartedActual,
    prevValue: conversationStarted30DaysBefore,
    changeRate: calculateChangeRate(
      conversationStartedActual,
      conversationStarted30DaysBefore
    ),
  };
  const replies = {
    value: repliesActual,
    prevValue: replies30DaysBefore,
    changeRate: calculateChangeRate(repliesActual, replies30DaysBefore),
  };

  const meetingsBooked = {
    value: meetData?.length || 0,
    prevValue: meetDataMonthBefore?.length || 0,
    changeRate: calculateChangeRate(
      meetData?.length || 0,
      meetDataMonthBefore?.length || 0
    ),
  };
  const currentWarmLeadsValue =
    await getShortenUrlWithClicksByUserIdAndDateRangeClicks(userId, {
      start,
      end,
    });
  const monthAgoWarmLeadsValue =
    await getShortenUrlWithClicksByUserIdAndDateRangeClicks(userId, {
      start: dateMonthBefore,
      end: dateRange.start,
    });
  const warmLeadsCurrentValue = sum(
    currentWarmLeadsValue.map((c) => c.clickList.list)
  );
  const warmLeadsMonthAgoValue = sum(
    monthAgoWarmLeadsValue.map((c) => c.clickList.list)
  );
  const warmLeads = {
    value: warmLeadsCurrentValue || 0,
    prevValue: warmLeadsMonthAgoValue || 0,
    changeRate: calculateChangeRate(
      warmLeadsCurrentValue || 0,
      warmLeadsMonthAgoValue || 0
    ),
  };

  const metaStats = await getUserMetaAdStats(
    userId,
    dateRange.start,
    dateRange.end
  );
  const reach = {
    value: metaStats.reach,
  };
  const graphData = getConversationStatsGraphDataByDateRange(
    chats,
    type,
    start,
    end,
    meetData
  );

  return {
    leads,
    totalLeads,
    reach,
    warmLeads,
    conversation,
    replies,
    graphData,
    meetingsBooked,
  };
};

const getAnalyticsStatsByUserId = async (userId, dateRange, type) => {
  const meetData = await getCalendlyEventsByDateRangeAndUserId(
    dateRange,
    userId
  );
  const meetingsBooked = meetData?.length || 0;
  const conversationData = await getConversationStatsByUserAndDateRange(
    userId,
    dateRange,
    type,
    meetData
  );
  const { replies, conversationStarted, leads, services } = conversationData;
  const { graphData } = conversationData;
  const featureUsage = await getFeatureStatsByFeatureByNames(userId, [
    'AI Messaging',
    'SMS',
  ]);
  const smsUsages = featureUsage.find((feature) => feature.name === 'SMS');
  const tokensUsages = featureUsage.find(
    (feature) => feature.name === 'AI Messaging'
  );
  services.sms.credits = {
    used:
      (services?.sms?.messageSent?.value || 0) +
      (services?.sms?.messagesReplyCount?.value || 0), // smsUsages?.used || 0
    remaining: smsUsages?.remaining || 0,
    all: smsUsages?.all || 0,
  };
  services.astreaux.tokens = {
    used: tokensUsages?.used || 0,
    remaining: tokensUsages?.remaining || 0,
    all: tokensUsages?.all || 0,
  };
  const metaStats = await getUserMetaAdStats(
    userId,
    dateRange.start,
    dateRange.end
  );
  services.meta.reach = metaStats.reach;
  services.meta.warmLead = 0; // TODO: Meeting booked (new lead without booking)
  services.meta.costPerLead = metaStats.cpl;
  return {
    leads,
    conversationStarted,
    replies,
    meetingsBooked,
    graphData,
    services,
  };
};
const exportCampaignDashboardByUserIdStats = async (
  userId,
  dateRange,
  statsType,
  type
) => {
  const stats = simplifyObject(
    await getDashboardStatsByUserId(userId, dateRange, statsType)
  );
  return exportObject([stats], type);
};
const exportCampaignAnalystByUserIdStats = async (
  userId,
  dateRange,
  statsType,
  type
) => {
  const stats = simplifyObject(
    await getAnalyticsStatsByUserId(userId, dateRange, statsType)
  );
  return exportObject([stats], type);
};
const exportCampaignDashboardByUserIdStatsGraph = async (
  userId,
  dateRange,
  statsType,
  type
) => {
  const stats =
    (await getDashboardStatsByUserId(userId, dateRange, statsType))
      ?.graphData || [];
  return exportObject(stats, type);
};
const exportCampaignAnalystByUserIdStatsGraph = async (
  userId,
  dateRange,
  statsType,
  type
) => {
  const stats =
    (await getAnalyticsStatsByUserId(userId, dateRange, statsType))
      ?.graphData || [];
  return exportObject(stats, type);
};
module.exports = {
  getConversationalLeadsByUserIdAndDateRange,
  exportCampaignConversationsByCampaignIdStats,
  exportCampaignDashboardByUserIdStats,
  getConversationStatsByUserAndDateRange,
  getAnalyticsStatsByUserId,
  getDashboardStatsByUserId,
  exportCampaignAnalystByUserIdStats,
  exportCampaignDashboardByUserIdStatsGraph,
  exportCampaignAnalystByUserIdStatsGraph,
  getCalendlyEventsByDateRangeAndUserId,
};
