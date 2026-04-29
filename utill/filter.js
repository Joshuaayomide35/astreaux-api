const { isArray } = require('lodash');
const moment = require('moment/moment');
const logger = require('../config/logger');
const { chatFilterFields } = require('./const');

const userUpdateFilterFields = (data) => {
  const allowedFields = [
    'firstName',
    'lastName',
    'phoneNumber',
    'country',
    'jobPosition',
    'companyName',
    'address',
    'linkedinUrl',
    'about',
    'campaignContext',
    'emailExample',
    'askAdditionalInfo',
  ];
  const filteredData = {};
  Object.keys(data).forEach((key) => {
    if (
      data[key] !== null &&
      data[key] !== undefined &&
      allowedFields.includes(key)
    ) {
      filteredData[key] = data[key];
    }
  });
  return filteredData;
};

const getNeededPlatformByCampaignPlatformsAndLeadPlatforms = (
  campaignPlatforms,
  leadPlatforms
) => {
  const commonPlatforms = campaignPlatforms.filter((platform) =>
    leadPlatforms.includes(platform)
  );
  return commonPlatforms;
};

const filterCampaignForStart = (date, time, timezone) => {
  const now = new Date(new Date().toUTCString());
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();
  date.setHours(hours, minutes, seconds);
  const dateTimeWithTimezone = date.getTime() + 1000 * 60 * 60 * timezone;
  logger.info(new Date(dateTimeWithTimezone));
  return dateTimeWithTimezone < now.getTime();
};

const filterChat = (chat, messages, filter) => {
  const { filterBy, value } = filter;
  if (!filterBy) return true;
  const checkFilter = (filterField, valueField) => {
    if (filterField === chatFilterFields.USERNAME) {
      const { firstname, lastname } = chat.Lead;
      const username = `${firstname.toLowerCase()} ${lastname.toLowerCase()}`;
      return valueField.some((n) => username.includes(n.toLowerCase()));
    }
    if (filterField === chatFilterFields.PLATFORM) {
      return value
        .map((v) => v.toUpperCase())
        .includes(chat.platform.toUpperCase());
    }
    if (filterField === chatFilterFields.WORDS) {
      const messageText = messages.map((message) => message.text).join(' ');
      return valueField.some((n) =>
        messageText.toLowerCase().includes(n.toLowerCase())
      );
    }
    if (filterField === chatFilterFields.TITLE) {
      const { firstname, lastname } = chat.Lead;
      const username = `Conversation with ${firstname.toLowerCase()} ${lastname.toLowerCase()}`;
      return valueField.some((n) =>
        username.toLowerCase().includes(n.toLowerCase())
      );
    }
    if (filterField === chatFilterFields.NAME) {
      const campaignName = chat.Campaign.name;
      return valueField.some((n) =>
        campaignName.toLowerCase().includes(n.toLowerCase())
      );
    }
    if (filterField === chatFilterFields.STATUS) {
      const campaignStatus = chat.Campaign.status;
      return campaignStatus.toLowerCase() === valueField.toLowerCase();
    }
    return false;
  };

  if (
    Array.isArray(value) &&
    Array.isArray(filterBy) &&
    value.length === filterBy.length
  ) {
    const filtersMapped = {};
    filterBy.forEach((filterField, index) => {
      if (filtersMapped[filterField]) {
        filtersMapped[filterField].push(value[index]);
      } else {
        filtersMapped[filterField] = [value[index]];
      }
    });
    return Object.keys(filtersMapped).every((name) =>
      checkFilter(name, filtersMapped[name])
    );
  }
  if (
    (Array.isArray(value) &&
      Array.isArray(filterBy) &&
      value.length !== filterBy.length) ||
    (Array.isArray(value) && !Array.isArray(filterBy)) ||
    (!Array.isArray(value) && Array.isArray(filterBy))
  ) {
    return true;
  }

  return checkFilter(filterBy, value);
};
const dateMinusMonth = (date, month) => {
  date = new Date(date);
  for (let i = 0; i < month; i++) {
    date.setMonth(date.getMonth() - 1);
  }
  return date;
};

const FilterDate = (startDate, endDate, month) => {
  if (!month || month < 1 || month > 37) {
    month = 36;
  }
  const nowDate = new Date(Date.now());
  startDate =
    startDate || dateMinusMonth(nowDate, month).toISOString().split('T')[0];
  endDate = endDate || nowDate.toISOString().split('T')[0];
  return { startDate, endDate };
};

const DailyFilterParam = (startDateI, endDateI) => {
  const { startDate, endDate } = FilterDate(startDateI, endDateI);
  return {
    time_range: { since: startDate, until: endDate },
    // time_increment: "1",
    level: 'ad',
  };
};
const TimeFilterParam = (startDate, endDate) => {
  return {
    ...DailyFilterParam(startDate, endDate),
    breakdowns: 'hourly_stats_aggregated_by_advertiser_time_zone',
  };
};
const FilterParam = (startDate, endDate, type) => {
  startDate = moment(startDate).format('YYYY-MM-DD');
  endDate = moment(endDate).format('YYYY-MM-DD');
  type = type || 'date';
  if (type.toLowerCase() === 'time') {
    return TimeFilterParam(startDate, endDate);
  }
  return DailyFilterParam(startDate, endDate);
};
module.exports = {
  userUpdateFilterFields,
  getNeededPlatformByCampaignPlatformsAndLeadPlatforms,
  filterCampaignForStart,
  filterChat,
  FilterParam,
};
