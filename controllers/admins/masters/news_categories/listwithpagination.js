const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/news_categories.model');

exports.listwithpagination = async (req, res) => masterHelper.listWithPagination(constants.MODELS.news_categories, schema, 'News Category', req, res);
