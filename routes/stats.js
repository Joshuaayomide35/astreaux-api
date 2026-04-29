const passport = require('passport');
const router = require('express').Router();
const {
  getConversationalLeadsByUserIdAndDateRange,
  getAnalyticsStatsByUserId,
  getDashboardStatsByUserId,
} = require('../services/stats-service');
const logger = require('../config/logger');

/**
 @typedef {object} ConversationalLeadsStatsResponse
 @property {string} date
 @property {number} conversationalLeads
 */
/**
 * GET /api/stats/conversationalLeads/users/:userId
 * @summary Get user Conversational Leads Stats
 * @tags Stats
 * @param {string} userId.path - ID of the User
 * @param {string} start.query - start date
 * @param {string} end.query - end date
 * @param {string} group.query - Group by (day, month, year), default is day
 * @return {Array<ConversationalLeadsStatsResponse>} 200 - The Result
 * */
router.get(
  '/conversationalLeads/users/:userId',
  passport.authenticate('jwt'),
  async (req, res) => {
    const { userId } = req.params;
    const { start, end, group } = req.query;
    const stats = await getConversationalLeadsByUserIdAndDateRange(
      userId,
      start,
      end,
      group
    );
    res.json(stats);
  }
);
/**
 * @typedef {object} AnalyticsStatsResponse
 * @property {number} leads - Total number of leads
 * @property {number} conversationStarted - Number of conversations started
 * @property {number} replies - Number of replies
 * @property {number} meetingsBooked - Number of meetings booked
 * @property {Array<GraphData>} graphData - Array of data points for the graph
 * @property {object} services - Stats breakdown for different services
 * @property {object} services.meta - Metadata for meta service statistics
 * @property {object} services.sms - SMS service statistics
 * @property {object} services.astreaux - Astreaux service statistics
 */

/**
 * @typedef {object} GraphData
 * @property {string} date - Date for the data point
 * @property {number} newLeads - Number of new leads
 * @property {number} messageSent - Messages sent on this date
 * @property {number} replies - Number of replies
 * @property {number} conversation - Number of conversations
 * @property {number} meetingBooked - Meetings booked on this date
 */

/**
 * GET /api/stats/analytics/users/:userId
 * @summary Retrieve user's dashboard statistics
 * @tags Stats
 * @param {string} userId.path - ID of the User
 * @param {string} start.query - Start date for statistics
 * @param {string} end.query - End date for statistics
 * @param {string} group.query - Group by (day, week, month, year), default is day
 * @return {AnalyticsStatsResponse} 200 - The Result
 * @example response - 200 - success response
 * {
 *     "leads": 3,
 *     "conversationStarted": 3,
 *     "replies": 3,
 *     "meetingsBooked": 0,
 *     "graphData": [
 *         {
 *             "date": "2024-10-28",
 *             "newLeads": 2,
 *             "messageSent": 2,
 *             "replies": 2,
 *             "conversation": 2,
 *             "meetingBooked": 0
 *         },
 *         {
 *             "date": "2024-10-29",
 *             "newLeads": 0,
 *             "messageSent": 3,
 *             "replies": 3,
 *             "conversation": 0,
 *             "meetingBooked": 0
 *         },
 *         {
 *             "date": "2024-10-30",
 *             "newLeads": 1,
 *             "messageSent": 5,
 *             "replies": 5,
 *             "conversation": 1,
 *             "meetingBooked": 0
 *         },
 *         {
 *             "date": "2024-10-31",
 *             "newLeads": 0,
 *             "messageSent": 1,
 *             "replies": 1,
 *             "conversation": 0,
 *             "meetingBooked": 0
 *         }
 *     ],
 *     "services": {
 *         "meta": {
 *             "messageSent": {
 *                 "value": 11,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "messageOpened": {
 *                 "value": 10,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "messagesReplyCount": {
 *                 "value": 11,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "leadCount": {
 *                 "value": 3,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "replyAtLeastOneMessage": {
 *                 "value": 3,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "messageReplyRate": 100,
 *             "conversationRate": 100,
 *             "reach": 144,
 *             "warmLead": 0,
 *             "costPerLead": 5.85
 *         },
 *         "sms": {
 *             "messageSent": {
 *                 "value": 0,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "messagesReplyCount": {
 *                 "value": 0,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "leadCount": {
 *                 "value": 0,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "replyAtLeastOneMessage": {
 *                 "value": 0,
 *                 "prevValue": 0,
 *                 "changeRate": 0
 *             },
 *             "messageReplyRate": 0,
 *             "conversationRate": 0,
 *             "credits": {
 *                 "used": 0,
 *                 "remaining": 0,
 *                 "all": 0
 *             }
 *         },
 *         "astreaux": {
 *             "totalLeads": 3,
 *             "tokens": {
 *                 "used": 0,
 *                 "remaining": 0,
 *                 "all": 0
 *             }
 *         }
 *     }
 * }
 */

/**
 * @typedef {object} DashboardStatsResponse
 * @property {number} leads - Total number of leads
 * @property {number} totalLeads - Total leads overall
 * @property {Reach} reach - Reach statistics
 * @property {WarmLeads} warmLeads - Warm leads statistics
 * @property {StatsChange} conversation - Conversation change statistics
 * @property {StatsChange} replies - Replies change statistics
 * @property {Array<GraphData>} graphData - Array of data points for the graph
 */

/**
 * @typedef {object} Reach
 * @property {number} value - Value of the reach
 */

/**
 * @typedef {object} WarmLeads
 * @property {number} value - Value of warm leads
 */

/**
 * @typedef {object} StatsChange
 * @property {number} value - Current value
 * @property {number} prevValue - Previous value
 * @property {number} changeRate - Change rate
 */

/**
 * GET /api/stats/dashboard/users/:userId
 * @summary Retrieve user's analytics statistics
 * @tags Stats
 * @param {string} userId.path - ID of the User
 * @param {string} start.query - Start date for statistics
 * @param {string} end.query - End date for statistics
 * @param {string} group.query - Group by (day, week, month, year), default is day
 * @return {DashboardStatsResponse} 200 - The Result
 * @example response - 200 - success response
 * {
 *     "leads": 3,
 *     "totalLeads": 3,
 *     "reach": {
 *         "value": 144
 *     },
 *     "warmLeads": {
 *         "value": 0
 *     },
 *     "conversation": {
 *         "value": 3,
 *         "prevValue": 0,
 *         "changeRate": 0
 *     },
 *     "replies": {
 *         "value": 3,
 *         "prevValue": 0,
 *         "changeRate": 0
 *     },
 *     "graphData": [
 *         {
 *             "date": "2024-10-28",
 *             "newLeads": 2,
 *             "messageSent": 2,
 *             "replies": 2,
 *             "conversation": 2,
 *             "meetingBooked": 0
 *         },
 *         {
 *             "date": "2024-10-29",
 *             "newLeads": 0,
 *             "messageSent": 3,
 *             "replies": 3,
 *             "conversation": 0,
 *             "meetingBooked": 0
 *         },
 *         {
 *             "date": "2024-10-30",
 *             "newLeads": 1,
 *             "messageSent": 5,
 *             "replies": 5,
 *             "conversation": 1,
 *             "meetingBooked": 0
 *         },
 *         {
 *             "date": "2024-10-31",
 *             "newLeads": 0,
 *             "messageSent": 1,
 *             "replies": 1,
 *             "conversation": 0,
 *             "meetingBooked": 0
 *         }
 *     ]
 * }
 */
// eslint-disable-next-line consistent-return
router.get('/:statsType/users/:userId', async (req, res) => {
  const { userId, statsType } = req.params;
  const { startDate, endDate } = req.query;
  let { type } = req.query;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (!start || !end) {
    return res.status(400).json({ error: 'Invalid date range' });
  }
  if (
    !type ||
    !['minute', 'hour', 'day', 'week', 'year', 'month'].includes(type)
  ) {
    type = 'day';
  }
  try {
    if (statsType === 'analytics') {
      const dashboard = await getAnalyticsStatsByUserId(
        userId,
        { start, end },
        type
      );
      res.json(dashboard);
    }
    if (statsType === 'dashboard') {
      const analytics = await getDashboardStatsByUserId(
        userId,
        { start, end },
        type
      );
      res.json(analytics);
    }
  } catch (error) {
    logger.error(
      `Error retrieving ${statsType} stats by user with id - ${userId}: ${error.message}`
    );
    res.status(500).json({
      error: `Failed to retrieve ${statsType} stats by user with id - ${userId}`,
    });
  }
});

module.exports = router;
