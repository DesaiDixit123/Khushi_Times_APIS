const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.analytics = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const publisherId = new mongoose.Types.ObjectId(req.token.publisherId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        // Find all published news IDs owned by this publisher
        const pubNews = await NewsModel.find({ publisherId, status: 'PUBLISHED' }).select('_id').lean();
        const pubNewsIds = pubNews.map(n => n._id);

        if (pubNewsIds.length === 0) {
            return responseManager.onSuccess('Publisher E-Paper analytics fetched successfully', {
                totalEPapersContainingMyNews: 0,
                totalMyNewsInEPapers: 0
            }, res);
        }

        const epapersCount = await EPaperModel.countDocuments({
            status: 'PUBLISHED',
            newsIds: { $in: pubNewsIds }
        });

        return responseManager.onSuccess('Publisher E-Paper analytics fetched successfully', {
            totalEPapersContainingMyNews: epapersCount,
            totalMyPublishedNews: pubNewsIds.length
        }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
