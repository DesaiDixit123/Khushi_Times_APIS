const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/organization_types.model');

exports.changestatus = async (req, res) => masterHelper.changeStatus(constants.MODELS.organization_types, schema, 'Organization Type', req, res);
