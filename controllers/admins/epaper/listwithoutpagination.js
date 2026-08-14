const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const epapersModel = require('../../../models/epaper/epapers.model');

exports.listwithoutpagination = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { search, isPaid } = req.body || {};
        const query = {};

        if (search && search.trim() !== '') {
            query.title = { $regex: search.trim(), $options: 'i' };
        }
        if (typeof isPaid === 'boolean' || isPaid === 'true' || isPaid === 'false') {
            query.isPaid = (isPaid === true || isPaid === 'true');
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const EPaperModel = primary.model(constants.MODELS.epapers, epapersModel);

        const list = await EPaperModel.find(query)
            .sort({ publicationDate: -1 })
            .lean();

        return responseManager.onSuccess('Admin E-Paper list without pagination fetched successfully', list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
