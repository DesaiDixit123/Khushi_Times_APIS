const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/publisher_types.model');

exports.listwithpagination = async (req, res) => {
    return masterHelper.listWithPagination(constants.MODELS.publisher_types, schema, 'Publisher Type', req, res);
};
