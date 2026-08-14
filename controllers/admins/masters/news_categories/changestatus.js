const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/news_categories.model');

exports.changestatus = async (req, res) => masterHelper.changeStatus(constants.MODELS.news_categories, schema, 'News Category', req, res);
