const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid E-Paper ID is required' }, res);
        }

        const publisherId = new mongoose.Types.ObjectId(req.token.publisherId);
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const epaper = await EPaperModel.findOne({ _id: id, status: 'PUBLISHED' }).lean();
        if (!epaper) return responseManager.badrequest({ message: 'Published E-Paper record not found' }, res);

        // Fetch publisher's own news included in this E-Paper
        const myIncludedNews = await NewsModel.find({
            _id: { $in: epaper.newsIds },
            publisherId: publisherId
        })
            .select('title shortDescription coverImage categoryId publishedAt readCount likeCount')
            .populate({ path: 'categoryId', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' })
            .lean();

        const result = {
            _id: epaper._id,
            title: epaper.title,
            publicationDate: epaper.publicationDate,
            publicationDateStr: epaper.publicationDateStr,
            edition: epaper.edition,
            coverImage: epaper.coverImage,
            pdfUrl: epaper.pdfUrl,
            totalNews: epaper.totalNews,
            myIncludedCount: myIncludedNews.length,
            myIncludedNews: myIncludedNews
        };

        return responseManager.onSuccess('Publisher E-Paper details fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
