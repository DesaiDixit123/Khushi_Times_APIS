const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/languages.model');

exports.changestatus = async (req, res) => masterHelper.changeStatus(constants.MODELS.languages, schema, 'Language', req, res);
