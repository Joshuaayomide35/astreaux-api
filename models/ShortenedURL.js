module.exports = (sequelize, DataTypes) => {
  const ShortenedURL = sequelize.define(
    'ShortenedURL',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        autoIncrement: true,
      },
      url: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isUrl: true,
        },
      },
      token: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      clicks: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        validate: {
          min: 0,
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      campaignId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
    },
    {}
  );
  ShortenedURL.associate = function (models) {
    ShortenedURL.belongsTo(models.Campaign, {
      foreignKey: 'campaignId',
      as: 'campaign',
    });
    ShortenedURL.hasMany(models.ShortenedURLClick, {
      foreignKey: 'shortenedURLId',
      as: 'clickList',
    });
  };
  return ShortenedURL;
};
