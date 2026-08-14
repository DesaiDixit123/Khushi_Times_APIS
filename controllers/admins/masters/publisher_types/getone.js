const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/publisher_types.model');

exports.getone = async (req, res) => {
    return masterHelper.getOneMaster(constants.MODELS.publisher_types, schema, 'Publisher Type', req, res);
};
