const responseManager = require('../../../utilities/response.manager');
const epaperGenerator = require('../../../utilities/epaperGenerator.util');
const moment = require('moment');

exports.generate = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        if (!req.token || !req.token.adminId) {
            return responseManager.unauthorisedRequest(res);
        }

        let { targetDate, edition, forceRegenerate } = req.body || {};
        const dateStr = targetDate ? moment(targetDate).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD');
        const ed = edition ? edition.trim() : 'Main';
        const isForce = forceRegenerate === true || forceRegenerate === 'true';

        const result = await epaperGenerator.generateEPaperForDate(dateStr, ed, isForce);

        if (result.success) {
            return responseManager.onSuccess(result.message, result.data, res);
        } else {
            return responseManager.badrequest({ message: result.message }, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
