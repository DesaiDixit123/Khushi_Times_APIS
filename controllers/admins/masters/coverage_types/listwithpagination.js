const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/coverage_types.model');

exports.listwithpagination = async (req, res) => masterHelper.listWithPagination(constants.MODELS.coverage_types, schema, 'Coverage Type', req, res);
