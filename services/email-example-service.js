const { EmailExample } = require('../models');

async function createEmailExample(userId, emailText) {
  try {
    const newEmail = await EmailExample.create({
      userId,
      emailText,
    });
    return newEmail;
  } catch (error) {
    throw new Error('Could not create email example');
  }
}

async function updateEmailExample(id, userId, emailText) {
  try {
    const [updatedRowsCount, updatedRows] = await EmailExample.update(
      { emailText },
      { where: { id, userId }, returning: true }
    );
    if (updatedRowsCount === 0) {
      throw new Error('Email example not found');
    }
    return updatedRows[0];
  } catch (error) {
    throw new Error('Could not update email example');
  }
}

async function getAllEmailExamples() {
  try {
    const emailExamples = await EmailExample.findAll();
    return emailExamples;
  } catch (error) {
    throw new Error('Could not fetch email examples');
  }
}

async function getEmailExampleById(id) {
  try {
    const emailExample = await EmailExample.findByPk(id);
    if (!emailExample) {
      throw new Error('Email example not found');
    }
    return emailExample;
  } catch (error) {
    throw new Error('Could not fetch email example');
  }
}

async function getEmailExamplesByUserId(userId) {
  try {
    const emailExamples = await EmailExample.findAll({ where: { userId } });
    return emailExamples;
  } catch (error) {
    throw new Error('Could not fetch email examples');
  }
}

async function deleteEmailExampleById(id) {
  try {
    const deletedCount = await EmailExample.destroy({ where: { id } });
    if (deletedCount === 0) {
      throw new Error('Email example not found');
    }
    return true;
  } catch (error) {
    throw new Error('Could not delete email example');
  }
}

module.exports = {
  createEmailExample,
  updateEmailExample,
  getAllEmailExamples,
  getEmailExampleById,
  getEmailExamplesByUserId,
  deleteEmailExampleById,
};
