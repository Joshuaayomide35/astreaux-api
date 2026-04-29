const fs = require('fs');

function readCSVFile(filePath) {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
        reject(err);
        return;
      }

      const lines = data.trim().split('\n');
      const headers = lines[0]
        .split(',')
        .map((header) => header.trim())
        .map((header) => renameHeader(header));
      const objects = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map((value) => value.trim());
        const obj = {};
        for (let j = 0; j < headers.length; j++) {
          obj[headers[j]] = values[j].replaceAll(/["']/g, '');
        }
        objects.push(obj);
      }
      resolve(objects.map((obj) => leadFieldMapper(obj)));
    });
  });
}

const renameHeader = (name) =>
  name
    .toLowerCase()
    .trim()
    .replaceAll(/[-_'" ]/g, '');
const leadFieldMapper = (lead) => {
  const allowedProperties = [
    'city',
    'email',
    'firstname',
    'lastname',
    'company',
    'phone',
    'jobtitle',
    'state',
    'facebook',
    'instagram',
    'phonenumber',
    'companyname',
  ];
  const filteredObject = {};

  for (const property of allowedProperties) {
    if (lead[property] !== undefined) {
      filteredObject[property] = lead[property];
    }
  }

  return filteredObject;
};
module.exports = {
  readCSVFile,
};
