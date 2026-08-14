const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { search, status } = req.body || {};
        const query = {};

        if (search && search.trim() !== '') {
            query.packageName = { $regex: search.trim(), $options: 'i' };
        }

        if (status && status !== 'all' && ['ACTIVE', 'INACTIVE'].includes(status.toUpperCase())) {
            query.status = status.toUpperCase();
        } else {
            query.status = 'ACTIVE';
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const list = await PackageModel.find(query)
            .sort({ displayOrder: 1, packageName: 1 })
            .populate([
                { path: 'features', model: primary.model(constants.MODELS.package_features, require('../../../models/masters/package_features.model')), select: 'name description' }
            ]).lean();

        return responseManager.onSuccess('Packages list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
