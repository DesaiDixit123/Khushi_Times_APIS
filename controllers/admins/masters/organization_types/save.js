const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/organization_types.model');

exports.save = async (req, res) => masterHelper.saveMaster(constants.MODELS.organization_types, schema, 'Organization Type', req, res);
