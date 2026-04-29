const crypto = require('crypto');
const {
  getStripeSubscriptionStatusBySubscriptionId,
} = require('../services/stripe-service');
const { authKeyServices } = require('../utill/const');

const encrypt = (data, encryptionHash) =>
  crypto.pbkdf2Sync(data, encryptionHash, 1, 128, 'sha1').toString('base64');

module.exports = (sequelize, DataTypes) => {
  /**
   * @typedef {object} User
   * @property {string} id
   * @property {string} email
   * @property {string} firstName
   * @property {string} lastName
   * @property {string} companyName
   * @property {string} createdAt - ISO Date
   * @property {string} updatedAt - ISO Date
   */
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV1,
        allowNull: false,
        primaryKey: true,
      },
      email: {
        type: DataTypes.STRING(50),
        validate: {
          isEmail: {
            args: true,
            msg: 'Invalid email!',
          },
        },
      },
      firstName: {
        type: DataTypes.STRING,
      },
      lastName: {
        type: DataTypes.STRING,
      },
      phoneNumber: {
        type: DataTypes.STRING,
      },
      country: {
        type: DataTypes.STRING,
      },
      jobPosition: {
        type: DataTypes.STRING,
      },
      companyName: {
        type: DataTypes.STRING,
      },
      address: {
        type: DataTypes.STRING,
      },
      linkedinUrl: {
        type: DataTypes.STRING,
      },
      about: {
        type: DataTypes.STRING,
      },
      campaignContext: {
        type: DataTypes.STRING,
      },
      refreshToken: {
        type: DataTypes.STRING,
        unique: true,
      },
      encryptionHash: {
        type: DataTypes.STRING,
      },
      encryptedPassword: {
        type: DataTypes.STRING,
      },
      resetPasswordToken: {
        type: DataTypes.STRING,
      },
      password: {
        type: DataTypes.VIRTUAL,
        set(password) {
          const encryptionHash = crypto.randomBytes(128).toString('base64');
          this.setDataValue('password', password);
          this.setDataValue('encryptionHash', encryptionHash);
          this.setDataValue(
            'encryptedPassword',
            encrypt(password, encryptionHash)
          );
        },
      },
      avatar: {
        type: DataTypes.STRING,
      },
      askAdditionalInfo: {
        type: DataTypes.BOOLEAN,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
      },
      stripeCustomerId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      subscriptionStatus: {
        type: DataTypes.VIRTUAL,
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
      isHubspotLoginIn: {
        type: DataTypes.VIRTUAL,
        get() {
          if (!this.authTokens) return false;
          return this.authTokens.some(
            (key) => key.service === authKeyServices.HUBSPOT
          );
        },
      },
      isCalendlyLoginIn: {
        type: DataTypes.VIRTUAL,
        get() {
          if (!this.authTokens) return false;
          return this.authTokens.some(
            (key) => key.service === authKeyServices.CALENDLY
          );
        },
      },
    },
    {
      scopes: {
        sensitive: {
          attributes: {
            include: [
              'refreshToken',
              'encryptionHash',
              'encryptedPassword',
              'resetPasswordToken',
            ],
          },
        },
      },
    }
  );
  User.addHook('afterFind', async (result) => {
    const processSubscriptions = async (user) => {
      if (user && user.subscription && user.subscription.stripeSubscriptionId) {
        user.dataValues.subscriptionStatus =
          await getStripeSubscriptionStatusBySubscriptionId(
            user.subscription.stripeSubscriptionId
          );
      }
    };

    if (Array.isArray(result)) {
      await Promise.all(result.map(processSubscriptions));
    } else if (result) {
      await processSubscriptions(result);
    }
  });
  User.prototype.toJSON = function () {
    const values = { ...this.get() };

    delete values.password;
    delete values.encryptionHash;
    delete values.encryptedPassword;
    delete values.refreshToken;
    return values;
  };

  User.prototype.isEqualPassword = function (password) {
    return encrypt(password, this.encryptionHash) === this.encryptedPassword;
  };

  User.associate = function (models) {
    User.hasMany(models.Campaign, { foreignKey: 'userId', as: 'campaigns' });
    User.hasMany(models.Lead, {
      foreignKey: 'customerId',
      as: 'leads',
    });
    User.hasMany(models.ServiceKey, {
      foreignKey: 'userId',
      as: 'serviceKeys',
    });
    User.hasMany(models.AuthToken, {
      foreignKey: 'userId',
      as: 'authTokens',
    });
    User.hasOne(models.Subscription, {
      foreignKey: 'userId',
      as: 'subscription',
    });
    User.addScope(
      'defaultScope',
      {
        attributes: {
          exclude: [
            'refreshToken',
            'encryptionHash',
            'encryptedPassword',
            'resetPasswordToken',
          ],
        },
        include: [
          {
            association: 'serviceKeys',
            attributes: ['type', 'service'],
            where: { campaignId: null },
            required: false,
          },
          {
            association: 'authTokens',
            attributes: ['service', 'expiredTime'],
            required: false,
          },
          {
            model: models.Subscription,
            as: 'subscription',
            required: false,
            include: [
              {
                model: models.SubscriptionPlan,
                as: 'subscriptionPlan',
                include: [
                  {
                    model: models.PlanFeature,
                    as: 'features',
                    required: false,
                  },
                ],
                required: false,
              },
            ],
          },
        ],
      },
      { override: true }
    );
  };

  return User;
};
