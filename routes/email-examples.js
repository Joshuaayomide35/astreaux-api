const passport = require('passport');
const router = require('express').Router();
const {
  createEmailExample,
  getEmailExampleById,
  getEmailExamplesByUserId,
  getAllEmailExamples,
  updateEmailExample,
  deleteEmailExampleById,
} = require('../services/email-example-service');

/**
 * GET /api/email-examples
 * @summary Get all email examples
 * @tags Email Examples
 * @return {Array<EmailExample>} 200 - List of email examples
 */
router.get('/', passport.authenticate('jwt'), async (req, res) => {
  try {
    const emailExamples = await getAllEmailExamples();
    res.json(emailExamples);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/email-examples/:id
 * @summary Get an email example by ID
 * @tags Email Examples
 * @param {string} id.path - ID of the email example
 * @return {EmailExample} 200 - The email example
 * @return {object} 404 - Email example not found
 */
router.get('/:id', passport.authenticate('jwt'), async (req, res) => {
  const { id } = req.params;
  try {
    const emailExample = await getEmailExampleById(id);
    res.json(emailExample);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

/**
 * GET /api/email-examples/user/:userId
 * @summary Get all email examples by user ID
 * @tags Email Examples
 * @param {string} userId.path - ID of the user
 * @return {Array<EmailExample>} 200 - List of email examples
 * @return {object} 404 - No email examples found for the user
 */
router.get('/user/:userId', passport.authenticate('jwt'), async (req, res) => {
  const { userId } = req.params;
  try {
    const emailExamples = await getEmailExamplesByUserId(userId);
    res.json(emailExamples);
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

/**
 * POST /api/email-examples
 * @summary Create a new email example
 * @tags Email Examples
 * @param {EmailExample} request.body.required - Email example data
 * @return {EmailExample} 200 - Created email example
 * @return {object} 400 - Error creating email example
 */
router.post('', passport.authenticate('jwt'), async (req, res) => {
  const { userId, emailText } = req.body;
  try {
    const newEmailExample = await createEmailExample(userId, emailText);
    res.json(newEmailExample);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * PUT /api/email-examples/:id
 * @summary Update an email example by ID
 * @tags Email Examples
 * @param {string} id.path - ID of the email example
 * @param {EmailExample} request.body.required - Updated email example data
 * @return {EmailExample} 200 - Updated email example
 * @return {object} 404 - Email example not found
 * @return {object} 400 - Error updating email example
 */
router.put('/:id', passport.authenticate('jwt'), async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;
  const { emailText } = req.body;
  try {
    const updatedEmailExample = await updateEmailExample(id, userId, emailText);
    res.json(updatedEmailExample);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

/**
 * DELETE /api/email-examples/:id
 * @summary Delete an email example by ID
 * @tags Email Examples
 * @param {string} id.path - ID of the email example
 * @return {boolean} 200 - Email example deleted successfully
 * @return {object} 404 - Email example not found
 * @return {object} 500 - Error deleting email example
 */
router.delete('/:id', passport.authenticate('jwt'), async (req, res) => {
  const { id } = req.params;
  try {
    const isDeleted = await deleteEmailExampleById(id);
    res.json({ deleted: isDeleted });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
