const {
  getTagsByUser,
  createTag,
  addTagToLead,
  removeTagFromLead,
  getTagsByLead,
  removeTag,
} = require('../services/tag-service');
const router = require('express').Router();
/**
 * @typedef {object} TagsResponse
 * @property {Array<Tag>} tags - List of tags
 */
/**
 * GET /api/tags/users/:userId
 * @summary Get all tags for a user
 * @tags Tags
 * @param {string} userId.path - ID of the user
 * @return {TagsResponse} 200 - List of tags for the user
 */
router.get('/users/:userId', async (req, res) => {
  const { userId } = req.params;
  const tags = await getTagsByUser(userId);
  res.json(tags);
});
/**
 * @typedef {object} TagsCreationBody
 * @property {string} name - name of tag
 */
/**
 * POST /api/tags/users/:userId
 * @summary Create a new tag for a user
 * @tags Tags
 * @param {string} userId.path - ID of the user
 * @param {TagsCreationBody} request.body.required - Tag creation data
 * @return {Tag} 200 - Created tag
 */
router.post('/users/:userId', async (req, res) => {
  const { userId } = req.params;
  const { name } = req.body;
  const tag = await createTag(userId, name);
  res.json(tag);
});
/**
 * @typedef {object} LeadTagsResponse
 * @property {Array<Tag>} tags - List of tags associated with the lead
 */
/**
 * GET /api/tags/leads/:leadId
 * @summary Get all tags associated with a lead
 * @tags Tags
 * @param {string} leadId.path - ID of the lead
 * @return {LeadTagsResponse} 200 - List of tags for the lead
 */
router.get('/leads/:leadId', async (req, res) => {
  const { leadId } = req.params;
  const tags = await getTagsByLead(leadId);
  res.json(tags);
});
/**
 * @typedef {object} TagToLeadRelationshipRequest
 * @property {string} leadId - Lead ID
 * @property {string} tagName - Tag name
 */
/**
 * POST /api/tags/add-to-lead
 * @summary Add a tag to a lead
 * @tags Tags
 * @param {TagToLeadRelationshipRequest} request.body.required - Add tag to lead data
 * @return {object} 200 - Success message
 */
router.post('/add-to-lead', async (req, res) => {
  const { leadId, tagName } = req.body;
  await addTagToLead(leadId, tagName);
  res.status(200).json({ message: 'Tag added to lead' });
});
/**
 * DELETE /api/tags/remove-from-lead
 * @summary Remove a tag from a lead
 * @tags Tags
 * @param {TagToLeadRelationshipRequest} request.body.required - Remove tag from lead data
 * @return {object} 200 - Success message
 */
router.delete('/remove-from-lead', async (req, res) => {
  const { leadId, tagName } = req.body;
  await removeTagFromLead(leadId, tagName);
  res.status(200).json({ message: 'Tag removed from lead' });
});
/**
 * DELETE /api/tags/remove/:tagId
 * @summary Remove a tag by id
 * @tags Tags
 * @param {string} tagId.path - ID of the tag
 * @return {object} 200 - Success message
 */
router.delete('/remove/:tagId', async (req, res) => {
  const { tagId } = req.params;
  await removeTag(tagId);
  res.status(200).json({ message: 'Tag removed' });
});
module.exports = router;
