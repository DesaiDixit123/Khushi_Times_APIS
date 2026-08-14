const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/languages.model');

exports.delete = async (req, res) => masterHelper.deleteMaster(constants.MODELS.languages, schema, 'Language', req, res);
