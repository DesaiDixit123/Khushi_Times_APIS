const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/organization_types.model');

exports.listwithpagination = async (req, res) => masterHelper.listWithPagination(constants.MODELS.organization_types, schema, 'Organization Type', req, res);
