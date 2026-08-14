const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.submit = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid news ID is required' }, res);
        }

        const publisherId = new mongoose.Types.ObjectId(req.token.publisherId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const pub = await PublisherModel.findById(publisherId).select('status').lean();
        if (!pub || pub.status !== 'APPROVED') {
            return responseManager.badrequest({ message: 'Access denied. Only APPROVED publishers can submit news for review.' }, res);
        }

        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const news = await NewsModel.findOne({ _id: new mongoose.Types.ObjectId(id), publisherId }).lean();
        if (!news) return responseManager.badrequest({ message: 'News record not found or access denied' }, res);

        if (!['DRAFT', 'REJECTED'].includes(news.status)) {
            return responseManager.badrequest({ message: `Cannot submit news with status '${news.status}'. Only DRAFT or REJECTED news can be submitted for review.` }, res);
        }

        const updated = await NewsModel.findByIdAndUpdate(id, {
            status: 'PENDING_REVIEW',
            rejectionReason: '',
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        return responseManager.onSuccess('News article submitted successfully for Admin review!', updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
