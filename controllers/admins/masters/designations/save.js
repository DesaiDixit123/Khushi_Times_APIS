const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/designations.model');

exports.save = async (req, res) => masterHelper.saveMaster(constants.MODELS.designations, schema, 'Designation', req, res);
