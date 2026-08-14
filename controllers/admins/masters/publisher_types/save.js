const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/publisher_types.model');

exports.save = async (req, res) => {
    return masterHelper.saveMaster(constants.MODELS.publisher_types, schema, 'Publisher Type', req, res);
};
