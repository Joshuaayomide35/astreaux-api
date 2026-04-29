const router = require('express').Router();
const { exportTypes, responseHeaderByFileType } = require('../utill/const');
const {
  exportCampaignConversationsByCampaignIdStats,
  exportCampaignDashboardByUserIdStats,
  exportCampaignAnalystByUserIdStats,
  exportCampaignDashboardByUserIdStatsGraph,
  exportCampaignAnalystByUserIdStatsGraph,
} = require('../services/stats-service');
/**
 * GET /api/export/stats/campaign/{campaignId}/conversations
 * @summary Export conversation stats for a specific campaign
 * @tags Export
 * @param {string} campaignId.path - ID of the campaign
 * @param {string} type.query - Export file type (CSV, JSON), default is CSV
 * @param {string} startDate.query - Start date of the stats range
 * @param {string} endDate.query - End date of the stats range
 * @return {file} 200 - Exported conversation stats file in requested format
 * */
router.get('/stats/campaign/:campaignId/conversations', async (req, res) => {
  const { campaignId } = req.params;
  const { startDate, endDate } = req.query;
  const type = req.query.type || exportTypes.CSV;
  const stats = await exportCampaignConversationsByCampaignIdStats(
    campaignId,
    type,
    startDate,
    endDate
  );
  res.setHeader(
    'Content-Type',
    responseHeaderByFileType['Content-Type'][type.toUpperCase()]
  );
  res.setHeader(
    'Content-Disposition',
    responseHeaderByFileType['Content-Disposition'][type.toUpperCase()]
  );
  res.send(stats);
});
/**
 * GET /api/export/stats/users/{userId}/{statsType}
 * @summary Export campaign stats for a user
 * @tags Export
 * @param {string} userId.path - ID of the User
 * @param {string} statsType.path - Type of stats (dashboard, analyst)
 * @param {string} startDate.query - Start date of the stats range
 * @param {string} endDate.query - End date of the stats range
 * @param {string} exportType.query - Export file type (CSV, JSON), default is CSV
 * @return {file} 200 - Exported user stats file in requested format
 * */
router.get('/stats/users/:userId/:statsType', async (req, res) => {
  const { userId, statsType } = req.params;
  const { startDate, endDate } = req.query;
  const type = req.query.exportType || exportTypes.CSV;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (!start || !end) {
    return res.status(400).json({ error: 'Invalid date range' });
  }
  const groupType = 'day';
  let stats;
  switch (statsType) {
    case 'dashboard': {
      stats = await exportCampaignDashboardByUserIdStats(
        userId,
        { start, end },
        groupType,
        type
      );
      break;
    }
    case 'analyst': {
      stats = await exportCampaignAnalystByUserIdStats(
        userId,
        { start, end },
        groupType,
        type
      );
      break;
    }
    default: {
      res.status(400).send('Invalid stats type. Valid: dashboard, analyst');
    }
  }
  res.setHeader(
    'Content-Type',
    responseHeaderByFileType['Content-Type'][type.toUpperCase()]
  );
  res.setHeader(
    'Content-Disposition',
    responseHeaderByFileType['Content-Disposition'][type.toUpperCase()]
  );
  res.send(stats);
});
/**
 * GET /api/export/stats/users/{userId}/{statsType}/graph
 * @summary Export graph data for user campaign stats
 * @tags Export
 * @param {string} userId.path - ID of the User
 * @param {string} statsType.path - Type of stats (dashboard, analyst)
 * @param {string} startDate.query - Start date of the stats range
 * @param {string} endDate.query - End date of the stats range
 * @param {string} groupType.query - Group by type (day, week, month, year), default is day
 * @param {string} exportType.query - Export file type (CSV, JSON), default is CSV
 * @return {file} 200 - Exported graph data in requested format
 * */
router.get('/stats/users/:userId/:statsType/graph', async (req, res) => {
  const { userId, statsType } = req.params;
  const { startDate, endDate } = req.query;
  let { groupType } = req.query;
  const type = req.query.exportType || exportTypes.CSV;
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (!start || !end) {
    return res.status(400).json({ error: 'Invalid date range' });
  }
  if (!groupType || !['day', 'week', 'year', 'month'].includes(groupType)) {
    groupType = 'day';
  }
  let stats;
  switch (statsType) {
    case 'dashboard': {
      stats = await exportCampaignDashboardByUserIdStatsGraph(
        userId,
        { start, end },
        groupType,
        type
      );
      break;
    }
    case 'analyst': {
      stats = await exportCampaignAnalystByUserIdStatsGraph(
        userId,
        { start, end },
        groupType,
        type
      );
      break;
    }
    default: {
      res.status(400).send('Invalid stats type. Valid: dashboard, analyst');
    }
  }
  res.setHeader(
    'Content-Type',
    responseHeaderByFileType['Content-Type'][type.toUpperCase()]
  );
  res.setHeader(
    'Content-Disposition',
    responseHeaderByFileType['Content-Disposition'][type.toUpperCase()]
  );
  res.send(stats);
});
module.exports = router;
