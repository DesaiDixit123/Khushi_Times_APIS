const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/designations.model');

exports.listwithoutpagination = async (req, res) => masterHelper.listWithoutPagination(constants.MODELS.designations, schema, 'Designation', req, res);
