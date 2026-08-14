const masterHelper = require('../masterHelper');
const constants = require('../../../../utilities/constants');
const schema = require('../../../../models/masters/news_categories.model');

exports.save = async (req, res) => masterHelper.saveMaster(constants.MODELS.news_categories, schema, 'News Category', req, res);
