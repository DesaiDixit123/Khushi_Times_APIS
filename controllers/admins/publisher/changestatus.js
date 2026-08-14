const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.changestatus = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { publisherId, status } = req.body;
        if (!publisherId || !mongoose.Types.ObjectId.isValid(publisherId)) {
            return responseManager.badrequest({ message: 'Valid publisher ID is required' }, res);
        }

        if (!status || !['PENDING', 'APPROVED', 'REJECTED'].includes(status.toUpperCase())) {
            return responseManager.badrequest({ message: 'Valid status (PENDING, APPROVED, REJECTED) is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const updated = await PublisherModel.findByIdAndUpdate(publisherId, {
            status: status.toUpperCase(),
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        if (!updated) {
            return responseManager.badrequest({ message: 'Publisher record not found' }, res);
        }

        delete updated.password;
        return responseManager.onSuccess(`Publisher status changed to ${status.toUpperCase()} successfully`, updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
