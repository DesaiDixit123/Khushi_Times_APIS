const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/languages.model');

exports.save = async (req, res) => masterHelper.saveMaster(constants.MODELS.languages, schema, 'Language', req, res);
