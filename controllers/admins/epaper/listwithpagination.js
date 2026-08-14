const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { page, limit, search, isPaid, dateFrom, dateTo } = req.body || {};
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {};

        if (search && search.trim() !== '') {
            query.title = { $regex: search.trim(), $options: 'i' };
        }

        if (typeof isPaid === 'boolean' || isPaid === 'true' || isPaid === 'false') {
            query.isPaid = (isPaid === true || isPaid === 'true');
        }

        if (dateFrom || dateTo) {
            query.publicationDate = {};
            if (dateFrom) query.publicationDate.$gte = new Date(dateFrom);
            if (dateTo) query.publicationDate.$lte = new Date(dateTo);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const options = {
            page,
            limit,
            sort: { publicationDate: -1 },
            lean: true
        };

        const result = await EPaperModel.paginate(query, options);
        return responseManager.onSuccess('Admin E-Paper list with pagination fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
