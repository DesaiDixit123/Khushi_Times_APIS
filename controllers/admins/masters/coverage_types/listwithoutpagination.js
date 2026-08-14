const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/coverage_types.model');

exports.listwithoutpagination = async (req, res) => masterHelper.listWithoutPagination(constants.MODELS.coverage_types, schema, 'Coverage Type', req, res);
