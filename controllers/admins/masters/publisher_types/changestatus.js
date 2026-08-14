const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/publisher_types.model');

exports.changestatus = async (req, res) => {
    return masterHelper.changeStatus(constants.MODELS.publisher_types, schema, 'Publisher Type', req, res);
};
