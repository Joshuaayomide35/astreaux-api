/**
 * @typedef {object} Tag
 * @property {string} id - ID of the tag
 * @property {string} name - Name of the tag
 * @property {string} userId - ID of the user to whom the tag belongs
 */
module.exports = (sequelize, DataTypes) => {
  const Tag = sequelize.define('Tag', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV1,
      allowNull: false,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  });

  Tag.associate = function (models) {
    Tag.belongsToMany(models.Lead, {
      through: 'LeadTags',
      foreignKey: 'tagId',
      otherKey: 'leadId',
    });
  };

  return Tag;
};
