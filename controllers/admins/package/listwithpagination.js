const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const packageModel = require('../../../models/package/packages.model');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit, search, durationType, status, minPrice, maxPrice, isUnlimited } = req.body;
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {};

        if (search && search.trim() !== '') {
            query.packageName = { $regex: search.trim(), $options: 'i' };
        }

        if (durationType && ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(durationType.toUpperCase())) {
            query.durationType = durationType.toUpperCase();
        }

        if (status && status !== 'all' && ['ACTIVE', 'INACTIVE'].includes(status.toUpperCase())) {
            query.status = status.toUpperCase();
        }

        if (minPrice !== undefined && minPrice !== null && minPrice !== '') {
            query.finalPrice = { ...query.finalPrice, $gte: parseFloat(minPrice) || 0 };
        }

        if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') {
            query.finalPrice = { ...query.finalPrice, $lte: parseFloat(maxPrice) || 0 };
        }

        if (isUnlimited !== undefined && isUnlimited !== null && isUnlimited !== '') {
            query.isUnlimited = isUnlimited === true || isUnlimited === 'true';
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PackageModel = primary.model(constants.MODELS.packages, packageModel);

        const options = {
            page,
            limit,
            sort: { finalPrice: 1, createdAtTimestamp: -1 },
            populate: [
                { path: 'features', model: primary.model(constants.MODELS.package_features, require('../../../models/masters/package_features.model')), select: 'name description' }
            ],
            lean: true
        };

        const result = await PackageModel.paginate(query, options);
        return responseManager.onSuccess('Packages list with pagination fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
