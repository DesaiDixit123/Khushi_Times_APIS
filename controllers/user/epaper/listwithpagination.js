const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');

exports.listwithpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { page, limit, search, isPaid } = req.body || {};
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = { status: 'PUBLISHED' };

        if (search && search.trim() !== '') {
            query.title = { $regex: search.trim(), $options: 'i' };
        }
        if (typeof isPaid === 'boolean' || isPaid === 'true' || isPaid === 'false') {
            query.isPaid = (isPaid === true || isPaid === 'true');
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const options = {
            page,
            limit,
            sort: { publicationDate: -1 },
            select: 'title publicationDate publicationDateStr edition coverImage totalNews price isPaid generatedAt purchaseCount downloadCount',
            lean: true
        };

        const result = await EPaperModel.paginate(query, options);
        return responseManager.onSuccess('Published E-Paper feed fetched successfully', result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
