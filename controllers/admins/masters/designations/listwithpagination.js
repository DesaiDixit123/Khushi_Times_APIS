const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/designations.model');

exports.listwithpagination = async (req, res) => masterHelper.listWithPagination(constants.MODELS.designations, schema, 'Designation', req, res);
