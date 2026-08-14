const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.delete = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { publisherId } = req.body;
        if (!publisherId || !mongoose.Types.ObjectId.isValid(publisherId)) {
            return responseManager.badrequest({ message: 'Valid publisherId is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const deleted = await PublisherModel.findByIdAndDelete(publisherId);
        if (!deleted) {
            return responseManager.badrequest({ message: 'Publisher record not found' }, res);
        }

        return responseManager.onSuccess('Publisher deleted successfully', null, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
