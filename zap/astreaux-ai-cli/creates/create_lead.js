const perform = async (z, bundle) => {
  const { campaignId, firstname, lastname, email, phone, city, state, company, jobtitle, facebook, instagram } = bundle.inputData;
  
  // Build body with only provided fields
  const body = {};
  if (firstname) body.firstname = firstname;
  if (lastname) body.lastname = lastname;
  if (email) body.email = email;
  if (phone) body.phone = phone;
  if (city) body.city = city;
  if (state) body.state = state;
  if (company) body.company = company;
  if (jobtitle) body.jobtitle = jobtitle;
  if (facebook) body.facebook = facebook;
  if (instagram) body.instagram = instagram;

  const response = await z.request({
    url: `https://app.astreaux.ai/api/campaigns/leads/${campaignId}/create`,
    method: 'POST',
    body,
  });

  return response.json;
};

module.exports = {
  key: 'create_lead',
  noun: 'Lead',
  display: {
    label: 'Create Lead',
    description: 'Create a new lead in Astreaux AI and add it to a campaign.',
  },
  operation: {
    inputFields: [
      { 
        key: 'campaignId', 
        required: true, 
        label: 'Campaign',
        dynamic: 'campaigns.id.name',
        helpText: 'Select the campaign to add this lead to'
      },
      { key: 'firstname', required: true, label: 'First Name' },
      { key: 'lastname', required: false, label: 'Last Name' },
      { key: 'email', required: false, label: 'Email' },
      { key: 'phone', required: false, label: 'Phone' },
      { key: 'city', required: false, label: 'City' },
      { key: 'state', required: false, label: 'State' },
      { key: 'company', required: false, label: 'Company' },
      { key: 'jobtitle', required: false, label: 'Job Title' },
      { key: 'facebook', required: false, label: 'Facebook URL' },
      { key: 'instagram', required: false, label: 'Instagram URL' },
    ],
    perform,
    sample: {
      id: 'lead_123',
      firstname: 'John',
      lastname: 'Doe',
      email: 'john.doe@example.com',
    },
  },
};


