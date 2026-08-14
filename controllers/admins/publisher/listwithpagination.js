const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit, search, status, publisherType, state, city, dateFrom, dateTo } = req.body;
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {};

        if (search && search.trim() !== '') {
            const searchRegex = new RegExp(search.trim(), 'i');
            query.$or = [
                { fullName: searchRegex },
                { publicationName: searchRegex },
                { email: searchRegex },
                { mobileNumber: searchRegex },
                { officialEmail: searchRegex }
            ];
        }

        if (status && status !== 'all' && ['PENDING', 'APPROVED', 'REJECTED'].includes(status.toUpperCase())) {
            query.status = status.toUpperCase();
        }

        if (publisherType && mongoose.Types.ObjectId.isValid(publisherType)) {
            query.publisherType = new mongoose.Types.ObjectId(publisherType);
        }

        if (state && state.trim() !== '') query.state = { $regex: state.trim(), $options: 'i' };
        if (city && city.trim() !== '') query.city = { $regex: city.trim(), $options: 'i' };

        if (dateFrom || dateTo) {
            query.createdAtTimestamp = {};
            if (dateFrom) query.createdAtTimestamp.$gte = new Date(dateFrom).getTime();
            if (dateTo) query.createdAtTimestamp.$lte = new Date(dateTo).getTime();
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            populate: [
                { path: 'publisherType', model: primary.model(constants.MODELS.publisher_types, require('../../../models/masters/publisher_types.model')), select: 'name' },
                { path: 'organizationType', model: primary.model(constants.MODELS.organization_types, require('../../../models/masters/organization_types.model')), select: 'name' },
                { path: 'designation', model: primary.model(constants.MODELS.designations, require('../../../models/masters/designations.model')), select: 'name' }
            ],
            lean: true
        };

        const result = await PublisherModel.paginate(query, options);
        if (result && result.docs) {
            result.docs.forEach(doc => delete doc.password);
        }

        return responseManager.onSuccess('Publisher applications paginated list fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
