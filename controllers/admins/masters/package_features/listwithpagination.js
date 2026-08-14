const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/package_features.model');

exports.listwithpagination = async (req, res) => masterHelper.listWithPagination(constants.MODELS.package_features, schema, 'Package Feature', req, res);
