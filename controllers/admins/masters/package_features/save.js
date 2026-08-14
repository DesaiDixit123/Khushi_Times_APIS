const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/package_features.model');

exports.save = async (req, res) => masterHelper.saveMaster(constants.MODELS.package_features, schema, 'Package Feature', req, res);
