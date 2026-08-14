const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/designations.model');

exports.getone = async (req, res) => masterHelper.getOneMaster(constants.MODELS.designations, schema, 'Designation', req, res);
