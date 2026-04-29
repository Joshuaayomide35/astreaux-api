/**
 * @typedef {object} Campaign
 * @property {string} id
 * @property {string} userId
 * @property {string} name
 * @property {string} startDate
 * @property {string} endDate
 * @property {number} timeZone
 * @property {string} productLink
 * @property {string} launchTime
 * @property {string} goals
 * @property {string} tone
 * @property {string} backgroundInfo
 * @property {string} type
 * @property {boolean} isHidden
 * @property {string} status
 * @property {string} messageTemplateId
 * @property {string} initialMessage
 * @property {string[]} platforms
 * @property {boolean} isFacebookLoginIn
 * @property {boolean} isFacebookAdConnected
 * @property {boolean} isInstagramConnected
 * @property {string} importFacebookLeadsCampaignId (UUID)
 */

const { campaignStatus, campaignTypes, birdRegion } = require('../utill/const');

module.exports = (sequelize, DataTypes) => {
  const Campaign = sequelize.define(
    'Campaign',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      startDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      endDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      timeZone: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      productLink: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      launchTime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      goals: {
        type: DataTypes.STRING,
      },
      tone: {
        type: DataTypes.STRING,
      },
      backgroundInfo: {
        type: DataTypes.STRING,
      },
      type: {
        type: DataTypes.STRING,
        defaultValue: campaignTypes.CUSTOM,
      },
      isHidden: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: campaignStatus.NEW,
      },
      messageTemplateId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      initialMessage: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      platforms: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        defaultValue: [],
      },
      region: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: birdRegion.us.group,
      },
      phoneId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      calendlyScheduleUrl: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: {
          isUrl: true,
        },
      },
      agentId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: 'Agents',
          key: 'id',
        },
      },
      importFacebookLeadsCampaignId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: {
          model: 'Campaign',
          key: 'id',
        },
      },
      isFacebookLoginIn: {
        type: DataTypes.VIRTUAL,
        get() {
          if (!this.serviceKeys) return false;
          return this.serviceKeys.some(
            (key) => key.type === 'ad_account' && key.service === 'facebook'
          );
        },
      },
      isFacebookAdConnected: {
        type: DataTypes.VIRTUAL,
        get() {
          if (!this.serviceKeys) return false;
          return this.serviceKeys.some(
            (key) => key.type === 'fb_page' && key.service === 'facebook'
          );
        },
      },
      isInstagramConnected: {
        type: DataTypes.VIRTUAL,
        get() {
          if (!this.serviceKeys) return false;
          return this.serviceKeys.some(
            (key) =>
              key.type === 'inst_business_account' &&
              key.service === 'instagram'
          );
        },
      },
    },
    {
      defaultScope: {
        include: [
          {
            association: 'serviceKeys',
            attributes: ['type', 'service'],
          },
          {
            association: 'campaignAttachmentData',
            attributes: ['id'],
          },
          {
            association: 'agent',
            required: false,
          },
          {
            association: 'shortenedUrl',
            required: false,
          },
        ],
      },
      scopes: {
        serviceKeys: {
          include: [
            {
              association: 'serviceKeys',
            },
          ],
        },
      },
    }
  );

  Campaign.associate = function (models) {
    Campaign.belongsTo(models.User, { foreignKey: 'userId', as: 'User' });
    Campaign.belongsTo(models.MessageTemplate, {
      foreignKey: 'messageTemplateId',
    });
    Campaign.belongsTo(models.Agent, { foreignKey: 'agentId', as: 'agent' });
    Campaign.hasMany(models.Chat, { foreignKey: 'campaignId' });
    Campaign.hasOne(models.FacebookAd, {
      foreignKey: 'campaignId',
      as: 'facebookAd',
    });
    Campaign.hasOne(models.ShortenedURL, {
      foreignKey: 'campaignId',
      as: 'shortenedUrl',
    });
    Campaign.hasOne(models.CampaignAttachmentData, {
      foreignKey: 'campaignId',
      as: 'campaignAttachmentData',
    });
    Campaign.hasMany(models.ServiceKey, {
      foreignKey: 'campaignId',
      as: 'serviceKeys',
    });
    Campaign.belongsTo(models.Campaign, {
      foreignKey: 'importFacebookLeadsCampaignId',
      as: 'importFacebookLeadsCampaign',
    });
    Campaign.hasMany(models.Campaign, {
      foreignKey: 'importFacebookLeadsCampaignId',
      as: 'campaignsImportedFacebookLeads',
    });
  };

  return Campaign;
};
