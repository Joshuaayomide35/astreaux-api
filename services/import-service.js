const { Lead } = require('../models');
const { normalizePhoneNumber } = require('../utill/mapper');

async function saveLeadsToDB(leads, customerId, origin = 'Manual') {
  const mappedContacts = leads.map((c) => {
    const contact = c.properties ? c.properties : c;
    if (contact.phone) contact.phone = normalizePhoneNumber(contact.phone);
    if (contact.mobilephone)
      contact.mobilephone = normalizePhoneNumber(contact.mobilephone);
    if (contact.hs_whatsapp_phone_number)
      contact.hs_whatsapp_phone_number = normalizePhoneNumber(
        contact.hs_whatsapp_phone_number
      );
    return {
      customerId,
      email: contact.email || contact.work_email,
      firstname: contact.firstname,
      lastname: contact.lastname,
      city: contact.city,
      company: contact.company,
      phone:
        contact.phone ||
        contact.mobilephone ||
        contact.hs_whatsapp_phone_number,
      jobtitle: contact.jobtitle,
      state: contact.state,
      facebook: undefined, // TODO
      instagram: undefined, // TODO
      origin,
    };
  });
  const existLeads = await Lead.findAll({ where: { customerId } });
  const existLeadsEmails = existLeads.map((lead) => lead.email);
  const contactsForSave = mappedContacts.filter(
    (contact) => !existLeadsEmails.includes(contact.email)
  );
  return await Lead.bulkCreate(contactsForSave);
}

async function importLeadsFromFile(userId, data) {
  await saveLeadsToDB(data, userId, 'File');
}

module.exports = { saveLeadsToDB, importLeadsFromFile };
