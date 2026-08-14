const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/designations.model');

exports.delete = async (req, res) => masterHelper.deleteMaster(constants.MODELS.designations, schema, 'Designation', req, res);
