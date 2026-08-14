const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const newsModel = require('../../../models/news/news.model');
const mongoose = require('mongoose');

exports.changestatus = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id, status } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid news ID is required' }, res);
        }

        if (!status || !['DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'PUBLISHED', 'SCHEDULED'].includes(status.toUpperCase())) {
            return responseManager.badrequest({ message: 'Valid status is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const NewsModel = primary.model(constants.MODELS.news, newsModel);

        const updated = await NewsModel.findByIdAndUpdate(id, {
            status: status.toUpperCase(),
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        if (!updated) return responseManager.badrequest({ message: 'News record not found' }, res);

        return responseManager.onSuccess(`News status updated to ${status.toUpperCase()} successfully`, updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
