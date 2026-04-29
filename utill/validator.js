const { existsSync } = require('node:fs');
const {
  campaignContactSpeed,
  messageTemplateTypes,
  platformList,
} = require('./const');

const isValidDateRange = (start, end) => {
  start = new Date(start);
  end = new Date(end);
  if (!start || !end) return false;
  if (start.getTime() < new Date().setHours(0, 0, 0, 0)) return false;
  return start.getTime() < end.getTime();
};
const isValidString = (string, min = 3, max = 55) => {
  if (!string) return false;
  return string.length >= min && string.length <= max;
};

const isValidLink = (link) => {
  const urlRegex = /^(ftp|http|https):\/\/[^ "]+$/;
  return urlRegex.test(link);
};
const isValidCampaignContactSpeed = (speed) => {
  return Object.values(campaignContactSpeed).includes(speed);
};
const isValidMessageTemplateType = (type) => {
  return Object.values(messageTemplateTypes).includes(type);
};
const isValidPlatform = (platform) => {
  return Object.values(platformList).includes(platform);
};
const isValidCampaignData = (data) => {
  let isPlatformsValid = true;
  if (data.platforms && data.platforms.length > 0) {
    const validPlatformsCount = data.platforms.filter((p) =>
      isValidPlatform(p)
    ).length;
    isPlatformsValid = data.platforms.length === validPlatformsCount;
  }
  const isValidRangeOfDate = isValidDateRange(data.startDate, data.endDate);
  const isValidName = isValidString(data.name);
  const isValidProductLink = isValidLink(data.productLink);

  const isValid =
    isValidName && isValidRangeOfDate && isValidProductLink && isPlatformsValid;
  const err = [];
  if (!isValid) {
    if (!isValidRangeOfDate) err.push('Invalid date range!');
    if (!isValidName) err.push('Invalid name!');
    if (!isValidProductLink) err.push('Invalid productLink!');
    if (!isPlatformsValid)
      err.push(`Invalid platforms. Can be only ${Object.values(platformList)}`);
  }
  return { isValid, err };
};
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
function isValidPhoneNumber(phoneNumber, isNeedNormalize = true) {
  phoneNumber = isNeedNormalize
    ? // eslint-disable-next-line global-require
      require('./mapper').normalizePhoneNumber(phoneNumber)
    : phoneNumber;
  const phoneRegex =
    /^\+\d{1,3}\s?\(?\d{1,4}\)?[\s.-]?\d{1,4}[\s.-]?\d{1,4}[\s.-]?\d{1,9}$/;
  return phoneRegex.test(phoneNumber);
}

function isValidInstagramLink(instagramLink) {
  const instagramRegex =
    /^(https?:\/\/)?(www\.)?instagram\.com\/[a-zA-Z0-9_]+\/?$/;
  return instagramRegex.test(instagramLink);
}
function isValidFacebookLink(facebookLink) {
  const facebookRegex =
    /^(https?:\/\/)?(www\.)?facebook\.com\/[a-zA-Z0-9.]+\/?$/;
  return facebookRegex.test(facebookLink);
}
const isValidFacebookFormLead = (lead) => {
  const { email, firstName, lastName, phone } = lead;
  if (email) {
    return isValidEmail(email);
  }
  if (
    isValidString(firstName, 1, 50) &&
    isValidString(lastName, 1, 50) &&
    phone
  ) {
    return isValidPhoneNumber(phone);
  }
  return true;
};
const validateFile = (file, maxSizeMb) => {
  if (!file) throw new Error("File 'import' is required");
  if (!existsSync(file.path)) throw new Error('File error!');
  if (file.size > maxSizeMb * 1024 * 1024)
    throw new Error(
      `File size exceeds the maximum limit - ${maxSizeMb} MB (exists ${(
        file.size /
        1024 /
        1024
      ).toFixed(2)} MB)`
    );
};
module.exports = {
  isValidDateRange,
  isValidCampaignData,
  isValidString,
  isValidLink,
  isValidCampaignContactSpeed,
  isValidMessageTemplateType,
  isValidPlatform,
  isValidEmail,
  isValidPhoneNumber,
  isValidInstagramLink,
  isValidFacebookLink,
  isValidFacebookFormLead,
  validateFile,
};
