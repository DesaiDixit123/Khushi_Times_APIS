const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/coverage_types.model');

exports.changestatus = async (req, res) => masterHelper.changeStatus(constants.MODELS.coverage_types, schema, 'Coverage Type', req, res);
