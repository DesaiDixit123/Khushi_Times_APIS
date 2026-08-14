const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/languages.model');

exports.listwithpagination = async (req, res) => masterHelper.listWithPagination(constants.MODELS.languages, schema, 'Language', req, res);
