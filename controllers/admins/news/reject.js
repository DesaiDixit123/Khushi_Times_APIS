const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.reject = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { id, rejectionReason } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid news ID is required' }, res);
        }

        rejectionReason = rejectionReason ? rejectionReason.trim() : '';
        if (!rejectionReason || rejectionReason.length < 5) {
            return responseManager.badrequest({ message: 'Rejection reason is required (minimum 5 characters)' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const news = await NewsModel.findById(id).lean();
        if (!news) return responseManager.badrequest({ message: 'News record not found' }, res);

        if (news.status !== 'PENDING_REVIEW') {
            return responseManager.badrequest({ message: `Cannot reject news with status '${news.status}'. Only PENDING_REVIEW news can be rejected.` }, res);
        }

        const adminId = new mongoose.Types.ObjectId(req.token.adminId);
        const now = new Date();

        const updated = await NewsModel.findByIdAndUpdate(id, {
            status: 'REJECTED',
            rejectionReason: rejectionReason,
            rejectedBy: adminId,
            rejectedAt: now,
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        return responseManager.onSuccess('News article REJECTED successfully', updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
