const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');
const publisherModel = require('../../../models/publisher/publishers.model');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const pub = await PublisherModel.findById(req.token.publisherId).select('status').lean();
        if (!pub || pub.status !== 'APPROVED') {
            return responseManager.badrequest({ message: 'Access denied. Only APPROVED publishers can view available packages.' }, res);
        }

        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const list = await PackageModel.find({ status: 'ACTIVE' })
            .sort({ displayOrder: 1, createdAtTimestamp: -1 })
            .populate([
                { path: 'features', model: primary.model(constants.MODELS.package_features, require('../../../models/masters/package_features.model')), select: 'name description' }
            ]).lean();

        return responseManager.onSuccess('Available active packages fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
