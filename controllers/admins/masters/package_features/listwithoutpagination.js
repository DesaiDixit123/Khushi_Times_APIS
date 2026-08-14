const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/package_features.model');

exports.listwithoutpagination = async (req, res) => masterHelper.listWithoutPagination(constants.MODELS.package_features, schema, 'Package Feature', req, res);
