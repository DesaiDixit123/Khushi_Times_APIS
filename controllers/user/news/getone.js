const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const { newsId } = req.body;
        if (!newsId || !mongoose.Types.ObjectId.isValid(newsId)) {
            return responseManager.badrequest({ message: 'Valid newsId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const newsObjId = new mongoose.Types.ObjectId(newsId);

        // Fetch news details and atomically increment readCount by 1
        const news = await NewsModel.findOneAndUpdate(
            { _id: newsObjId, status: 'PUBLISHED', publishedAt: { $lte: new Date() } },
            { $inc: { readCount: 1 } },
            { new: true }
        ).populate([
            { path: 'publisherId', model: primary.model(constants.MODELS.publishers, publisherModel), select: 'publicationName publisherLogo fullName aboutPublisher websiteUrl' },
            { path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
            { path: 'languageId', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' }
        ]).lean();

        if (!news) {
            return responseManager.badrequest({ message: 'Published news article not found' }, res);
        }

        let isLiked = false;
        let isSaved = false;
        let userId = null;

        if (req.token && req.token.userId && mongoose.Types.ObjectId.isValid(req.token.userId)) {
            userId = new mongoose.Types.ObjectId(req.token.userId);

            const LikeModel = primary.model(constants.MODELS.news_likes, require('../../../models/news/news_likes.model'));
            const SaveModel = primary.model(constants.MODELS.news_saves, require('../../../models/news/news_saves.model'));

            const [likedDoc, savedDoc] = await Promise.all([
                LikeModel.findOne({ userId, newsId: newsObjId }).select('_id').lean(),
                SaveModel.findOne({ userId, newsId: newsObjId }).select('_id').lean()
            ]);

            if (likedDoc) isLiked = true;
            if (savedDoc) isSaved = true;
        }

        // Record Read Event silently
        try {
            const ReadModel = primary.model(constants.MODELS.news_reads, require('../../../models/news/news_reads.model'));
            await ReadModel.create({
                userId: userId,
                newsId: newsObjId,
                ipAddress: req.ip || '',
                userAgent: req.headers['user-agent'] || '',
                createdAtTimestamp: Date.now()
            });
        } catch (e) {
            // Ignore non-fatal view log error
        }

        const result = { ...news, isLiked, isSaved };
        return responseManager.onSuccess('Published news details fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
