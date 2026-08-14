const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');
const publisherModel = require('../../../models/publisher/publishers.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { packageId } = req.body;
        if (!packageId || !mongoose.Types.ObjectId.isValid(packageId)) {
            return responseManager.badrequest({ message: 'Valid package ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const pub = await PublisherModel.findById(req.token.publisherId).select('status').lean();
        if (!pub || pub.status !== 'APPROVED') {
            return responseManager.badrequest({ message: 'Access denied. Only APPROVED publishers can view package details.' }, res);
        }

        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const pkg = await PackageModel.findOne({ _id: packageId, status: 'ACTIVE' })
            .populate([
                { path: 'features', model: primary.model(constants.MODELS.package_features, require('../../../models/masters/package_features.model')), select: 'name description' }
            ]).lean();

        if (!pkg) return responseManager.badrequest({ message: 'Active package not found' }, res);

        return responseManager.onSuccess('Package details fetched successfully', pkg, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
