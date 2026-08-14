const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.approve = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { publisherId } = req.body;
        if (!publisherId || !mongoose.Types.ObjectId.isValid(publisherId)) {
            return responseManager.badrequest({ message: 'Valid publisher ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const publisher = await PublisherModel.findById(publisherId).lean();
        if (!publisher) {
            return responseManager.badrequest({ message: 'Publisher record not found' }, res);
        }

        if (publisher.status === 'APPROVED') {
            return responseManager.badrequest({ message: 'Publisher application is already approved' }, res);
        }

        const adminId = new mongoose.Types.ObjectId(req.token.adminId);

        const updated = await PublisherModel.findByIdAndUpdate(publisherId, {
            status: 'APPROVED',
            approvedBy: adminId,
            approvedAt: new Date(),
            rejectionReason: '',
            updatedAtTimestamp: Date.now()
        }, { new: true }).lean();

        delete updated.password;
        return responseManager.onSuccess('Publisher application APPROVED successfully', updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
