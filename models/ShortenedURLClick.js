/**
 * @typedef {object} ShortenedURLClick
 * @property {string} id - ID of the tag
 * @property {string} shortenedURLId - Name of the tag
 */
module.exports = (sequelize, DataTypes) => {
  const ShortenedURLClick = sequelize.define('ShortenedURLClick', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true,
    },
    shortenedURLId: {
      type: DataTypes.UUIDV4,
      allowNull: false,
    },
  });

  ShortenedURLClick.associate = function (models) {
    ShortenedURLClick.belongsTo(models.ShortenedURL, {
      foreignKey: 'shortenedURLId',
      as: 'shortenedURL',
    });
  };

  return ShortenedURLClick;
};
