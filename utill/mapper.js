const { messageSenderList, botRoles, campaignStatus } = require('./const');
const { isValidEmail, isValidPhoneNumber } = require('./validator');
const { API_URL } = require('../config/constants');

const mapOpenAIRoleBySender = (sender) => {
  let role;
  switch (sender) {
    case messageSenderList.BOT: {
      role = botRoles.ASSISTANT;
      break;
    }
    case messageSenderList.LEAD: {
      role = botRoles.USER;
      break;
    }
    case messageSenderList.MANAGER: {
      role = botRoles.ASSISTANT;
      break;
    }
    case messageSenderList.SYSTEM: {
      role = botRoles.SYSTEM;
      break;
    }
    default: {
      break;
    }
  }
  return role;
};

function normalizePhoneNumber(phoneNumber, countryCode = '+1') {
  let normalizedNumber = phoneNumber.replace(/[^\d+]/g, '');
  if (!normalizedNumber.startsWith('+')) {
    normalizedNumber = `${countryCode}${normalizedNumber}`;
  }
  return normalizedNumber;
}

const mapStatusByRequestToCampaignStatus = (requestStatus) => {
  switch (requestStatus) {
    case 'stop':
      return campaignStatus.STOPPED;
    case 'close':
      return campaignStatus.CLOSED;
    case 'active':
      return campaignStatus.ACTIVE;
    case 'new':
      return campaignStatus.NEW;
    default:
      return null;
  }
};

const getFieldValue = (lead, fieldNames) => {
  const field = lead.field_data
    .filter((f) => {
      const lowercaseName = f.name.toLowerCase();
      return fieldNames.some(
        (fieldName) => lowercaseName.toLowerCase() === fieldName.toLowerCase()
      );
    })
    .map((f) => f.name.toLowerCase())
    .find((name) =>
      fieldNames.some((fieldName) => name === fieldName.toLowerCase())
    );

  if (field) {
    const foundField = lead.field_data.find(
      (f) => f.name.toLowerCase() === field
    );
    return foundField && foundField.values && foundField.values[0]
      ? foundField.values[0]
      : null;
  }

  return null;
};

const mapLeadFields = (lead) => {
  const firstNameVariants = [
    'first_name',
    'firstname',
    'first',
    'given_name',
    'givenname',
    'name_first',
    'fname',
    'first-name',
    'forename',
    'personal_name',
    'prename',
    'christian_name',
  ];

  const lastNameVariants = [
    'last_name',
    'lastname',
    'last',
    'surname',
    'family_name',
    'familyname',
    'name_last',
    'lname',
    'last-name',
    'secondname',
    'sir_name',
    'paternal_name',
  ];

  const fullNameVariants = [
    'full_name',
    'fullname',
    'name',
    'complete_name',
    'full-name',
    'complete_name_field',
    'total_name',
    'whole_name',
    'FULL_NAME',
  ];

  const mobilePhoneVariants = [
    'mobile_phone',
    'mobilephone',
    'phone',
    'mobile',
    'cell',
    'phone_number',
    'contact_number',
    'cellular',
    'tel',
    'telephone',
    'mobile_number',
    'contact_tel',
    'phone_contact',
    'PHONE',
  ];

  const emailVariants = [
    'email',
    'email_address',
    'emailaddress',
    'contact_email',
    'email_contact',
    'mail',
    'electronic_mail',
    'e_mail',
    'work_email',
    'personal_email',
    'primary_email',
    'EMAIL',
  ];

  const excludedPrefixes = [
    'company',
    'org',
    'business',
    'corp',
    'enterprise',
    'workplace',
    'organization',
    'corporate',
  ];

  const fullName = getFieldValue(lead, fullNameVariants);

  let firstName = getFieldValue(
    lead,
    firstNameVariants.filter(
      (variant) => !excludedPrefixes.some((prefix) => variant.includes(prefix))
    )
  );

  let lastName = getFieldValue(
    lead,
    lastNameVariants.filter(
      (variant) => !excludedPrefixes.some((prefix) => variant.includes(prefix))
    )
  );

  const mobilePhone = getFieldValue(lead, mobilePhoneVariants);
  const email = getFieldValue(lead, emailVariants);

  const facebookLeadgenId = lead.id || null;
  const facebookAdId = lead.ad_id || null;
  const facebookFormId = lead.form_id || null;

  if (fullName) {
    const nameParts = fullName.split(/\s+/);
    // eslint-disable-next-line prefer-destructuring
    firstName = nameParts[0];
    lastName = nameParts.slice(1).join(' ') || null;
  }

  return {
    firstName: firstName || null,
    lastName: lastName || null,
    phone: mobilePhone || null,
    email: email || null,
    leadGenFormId: facebookLeadgenId,
    facebookAdId,
    facebookFormId,
  };
};
const normalizeFacebookFormLead = (lead) => {
  const { firstName, firstname, lastName, lastname, email, phone } = lead;
  const normalizedFacebookFormLead = {
    firstName: firstName || firstname,
    lastName: lastName || lastname,
    email: undefined,
    phone: undefined,
  };
  if (email && isValidEmail(email)) {
    normalizedFacebookFormLead.email = email;
  }
  if (phone && isValidPhoneNumber(phone, false)) {
    normalizedFacebookFormLead.phone = phone;
  }
  return normalizedFacebookFormLead;
};
const mapFacebookFormLeadDataToLead = (lead, userId, platform) => {
  return {
    firstname: lead.firstName,
    lastname: lead.lastName,
    phone: lead.phone,
    email: lead.email,
    customerId: userId,
    origin: platform,
  };
};
const subscriptionStatus = {
  AWAITING_PAYMENT: 'AWAITING_PAYMENT',
  PAYMENT_EXPIRED: 'PAYMENT_EXPIRED',
  TRIAL: 'TRIAL',
  ACTIVE: 'ACTIVE',
  PAYMENT_WAITING: 'PAYMENT_WAITING',
  CANCELED: 'CANCELED',
  UNPAID: 'UNPAID',
  PAUSED: 'PAUSED',
};
const stripeSubscriptionStatusMapper = (status) => {
  const statusMap = {
    incomplete: subscriptionStatus.AWAITING_PAYMENT,
    incomplete_expired: subscriptionStatus.PAYMENT_EXPIRED,
    trialing: subscriptionStatus.TRIAL,
    active: subscriptionStatus.ACTIVE,
    past_due: subscriptionStatus.PAYMENT_WAITING,
    canceled: subscriptionStatus.CANCELED,
    unpaid: subscriptionStatus.UNPAID,
    paused: subscriptionStatus.PAUSED,
  };

  return statusMap[status] || 'UNKNOWN_STATUS';
};
const mapCalendlyUserReq = (calendlyUser) => ({
  avatarUrl: calendlyUser.avatar_url,
  email: calendlyUser.email,
  locale: calendlyUser.locale,
  name: calendlyUser.name,
  schedulingUrl: calendlyUser.scheduling_url,
  slug: calendlyUser.slug,
  timezone: calendlyUser.timezone,
});

const mapShortedUrlToDto = (shortedUrl, NORMALIZE_URL) => {
  if (!NORMALIZE_URL) {
    NORMALIZE_URL = API_URL;
  }
  if (!NORMALIZE_URL.endsWith('/')) {
    NORMALIZE_URL += '/';
  }
  return {
    originalURL: shortedUrl.url,
    shortedUrl: `${NORMALIZE_URL}redirect/${shortedUrl.token}`,
    token: shortedUrl.token,
    campaignId: shortedUrl.campaignId,
    clicks: shortedUrl.clicks,
    clickList: shortedUrl.clickList,
  };
};
const mapCalendlyEventToDto = (event, campaignByScheduleUrl = []) => {
  const campaign = campaignByScheduleUrl.find(
    (c) => c.calendlyScheduleUrl === event.type.scheduling_url
  );
  return {
    id: {
      uri: event.uri,
      externalId: event.calendar_event.external_id,
      type: event.calendar_event.kind,
    },
    event: {
      title: event.name,
      status: event.status,
      type: event.type.type,
      description: {
        plain: event.type.description_plain,
        html: event.type.description_html,
      },
      duration: event.type.duration,
      color: event.type.color,
      schedulingUrl: event.type.scheduling_url,
    },
    timing: {
      start: event.start_time,
      end: event.end_time,
      created: event.created_at,
      updated: event.updated_at,
    },
    location: {
      type: event.location.type,
      value: event.location.location || event.location.join_url || null,
      additionalInfo: event.location.additional_info || null,
    },
    participants: {
      organizer: {
        name: event.event_memberships[0]?.user_name,
        email: event.event_memberships[0]?.user_email,
        userId: event.event_memberships[0]?.user.split('/').pop(),
      },
      guests: event.event_guests.map((guest) => ({
        email: guest.email,
        created: guest.created_at,
        updated: guest.updated_at,
      })),
      invitees: event.invitees,
      counter: event.invitees_counter,
    },
    notes: {
      plain: event.meeting_notes_plain,
      html: event.meeting_notes_html,
    },
    campaign: campaign
      ? {
          id: campaign.id,
          name: campaign.name,
        }
      : null,
  };
};
const mapCalendlyEventsToDto = (events, campaignByScheduleUrl = []) =>
  events.map((e) => mapCalendlyEventToDto(e, campaignByScheduleUrl));
module.exports = {
  mapOpenAIRoleBySender,
  normalizePhoneNumber,
  mapStatusByRequestToCampaignStatus,
  mapLeadFields,
  normalizeFacebookFormLead,
  mapFacebookFormLeadDataToLead,
  stripeSubscriptionStatusMapper,
  subscriptionStatus,
  mapCalendlyUserReq,
  mapShortedUrlToDto,
  mapCalendlyEventToDto,
  mapCalendlyEventsToDto,
};
