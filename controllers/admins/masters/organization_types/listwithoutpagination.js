const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/organization_types.model');

exports.listwithoutpagination = async (req, res) => masterHelper.listWithoutPagination(constants.MODELS.organization_types, schema, 'Organization Type', req, res);
