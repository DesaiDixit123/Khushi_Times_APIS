const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/designations.model');

exports.changestatus = async (req, res) => masterHelper.changeStatus(constants.MODELS.designations, schema, 'Designation', req, res);
