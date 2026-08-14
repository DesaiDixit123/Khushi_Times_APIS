const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { search, status, publisherType } = req.body || {};
        const query = {};

        if (search && search.trim() !== '') {
            const searchRegex = new RegExp(search.trim(), 'i');
            query.$or = [
                { fullName: searchRegex },
                { publicationName: searchRegex },
                { email: searchRegex },
                { mobileNumber: searchRegex }
            ];
        }

        if (status && status !== 'all' && ['PENDING', 'APPROVED', 'REJECTED'].includes(status.toUpperCase())) {
            query.status = status.toUpperCase();
        }

        if (publisherType && mongoose.Types.ObjectId.isValid(publisherType)) {
            query.publisherType = new mongoose.Types.ObjectId(publisherType);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const list = await PublisherModel.find(query)
            .sort({ fullName: 1 })
            .select('-password')
            .populate([
                { path: 'publisherType', model: primary.model(constants.MODELS.publisher_types, require('../../../models/masters/publisher_types.model')), select: 'name' },
                { path: 'organizationType', model: primary.model(constants.MODELS.organization_types, require('../../../models/masters/organization_types.model')), select: 'name' }
            ]).lean();

        return responseManager.onSuccess('Publisher applications non-paginated list fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
