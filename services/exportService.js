const { Parser } = require('json2csv');
const XLSX = require('xlsx');
const { exportTypes } = require('../utill/const');

const exportCsv = async (object, separator = ',') => {
  return new Promise((resolve, reject) => {
    try {
      const json2csvParser = new Parser({ delimiter: separator });
      const csv = json2csvParser.parse(object);
      resolve(Buffer.from(csv, 'utf-8'));
    } catch (error) {
      reject(error);
    }
  });
};

const exportExcel = async (object) => {
  if (Object.keys(object).length === 0) object = [];
  return new Promise((resolve, reject) => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(object);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
      const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
      resolve(buffer);
    } catch (error) {
      reject(error);
    }
  });
};
const simplifyObject = (obj, prefix = '') => {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    const newKey = prefix ? `${prefix}_${key}` : key;

    if (typeof value === 'object' && !Array.isArray(value) && value !== null) {
      Object.assign(acc, simplifyObject(value, newKey));
    } else if (!Array.isArray(value)) {
      acc[newKey] = value;
    }

    return acc;
  }, {});
};
const exportObject = async (object, type) => {
  if (Object.keys(object).length === 0) object = {};
  let buffer;
  switch (type) {
    case exportTypes.EXCEL: {
      buffer = await exportExcel(object);
      break;
    }
    case exportTypes.CSV: {
      buffer = await exportCsv(object);
      break;
    }
    default: {
      throw new Error('Unsupported export type');
    }
  }
  return buffer;
};

module.exports = { exportObject, simplifyObject };
