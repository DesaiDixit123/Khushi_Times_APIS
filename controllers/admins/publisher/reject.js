const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.reject = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { publisherId, rejectionReason } = req.body;
        if (!publisherId || !mongoose.Types.ObjectId.isValid(publisherId)) {
            return responseManager.badrequest({ message: 'Valid publisher ID is required' }, res);
        }

        rejectionReason = rejectionReason ? rejectionReason.trim() : '';
        if (!rejectionReason || rejectionReason.length < 5) {
            return responseManager.badrequest({ message: 'Rejection reason is required (minimum 5 characters)' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const publisher = await PublisherModel.findById(publisherId).lean();
        if (!publisher) {
            return responseManager.badrequest({ message: 'Publisher record not found' }, res);
        }

        if (publisher.status === 'REJECTED') {
            return responseManager.badrequest({ message: 'Publisher application is already rejected' }, res);
        }

        const adminId = new mongoose.Types.ObjectId(req.token.adminId);

        const updated = await PublisherModel.findByIdAndUpdate(publisherId, {
            status: 'REJECTED',
            rejectionReason: rejectionReason,
            rejectedBy: adminId,
            rejectedAt: new Date(),
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        delete updated.password;
        return responseManager.onSuccess('Publisher application REJECTED successfully', updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
