const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const publisherModel = require('../../../models/publisher/publishers.model');

exports.login = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { username, password, fcm_token } = req.body;
        username = username ? username.trim() : '';
        password = password ? password.trim() : '';

        if (!username || !password) {
            return responseManager.badrequest({ message: 'Username (email or mobile number) and password are required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const PublisherModel = primary.model(constants.MODELS.publishers, publisherModel);

        const publisher = await PublisherModel.findOne({
            $or: [
                { email: username.toLowerCase() },
                { mobileNumber: username }
            ]
        }).lean();

        if (!publisher) return responseManager.badrequest({ message: 'Invalid credentials' }, res);

        const decryptedPassword = await helper.passwordDecryptor(publisher.password);
        if (decryptedPassword !== password) return responseManager.badrequest({ message: 'Invalid credentials' }, res);

        const token = await helper.generateAccessToken({ publisherId: publisher._id.toString() });

        if (fcm_token) {
            await PublisherModel.findByIdAndUpdate(publisher._id, { fcm_token: fcm_token });
        }

        const publisherData = { ...publisher };
        delete publisherData.password;

        return responseManager.onSuccess('Publisher login successful', { token, publisher: publisherData }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
