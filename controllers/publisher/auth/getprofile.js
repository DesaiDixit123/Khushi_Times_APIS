const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const publisherModel = require('../../../models/publisher/publishers.model');

exports.getprofile = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.publisherId) {
            return responseManager.unauthorisedRequest(res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const publisher = await PublisherModel.findById(req.token.publisherId)
            .populate([
                { path: 'publisherType', model: primary.model(constants.MODELS.publisher_types, require('../../../models/masters/publisher_types.model')), select: 'name' },
                { path: 'organizationType', model: primary.model(constants.MODELS.organization_types, require('../../../models/masters/organization_types.model')), select: 'name' },
                { path: 'designation', model: primary.model(constants.MODELS.designations, require('../../../models/masters/designations.model')), select: 'name' },
                { path: 'languages', model: primary.model(constants.MODELS.languages, require('../../../models/masters/languages.model')), select: 'name' },
                { path: 'newsCategories', model: primary.model(constants.MODELS.news_categories, require('../../../models/masters/news_categories.model')), select: 'name' },
                { path: 'coverageTypes', model: primary.model(constants.MODELS.coverage_types, require('../../../models/masters/coverage_types.model')), select: 'name' }
            ]).lean();

        if (!publisher) return responseManager.badrequest({ message: 'Publisher profile not found' }, res);

        delete publisher.password;
        return responseManager.onSuccess('Publisher profile fetched successfully', publisher, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
