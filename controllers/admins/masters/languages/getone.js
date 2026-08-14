const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/languages.model');

exports.getone = async (req, res) => masterHelper.getOneMaster(constants.MODELS.languages, schema, 'Language', req, res);
