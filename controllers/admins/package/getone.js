const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');
const mongoose = require('mongoose');

exports.getone = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid package ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const pkg = await PackageModel.findById(id)
            .populate([
                { path: 'features', model: primary.model(constants.MODELS.package_features, require('../../../models/masters/package_features.model')), select: 'name description' }
            ]).lean();

        if (!pkg) {
            return responseManager.badrequest({ message: 'Package not found' }, res);
        }

        return responseManager.onSuccess('Package details fetched successfully', pkg, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
