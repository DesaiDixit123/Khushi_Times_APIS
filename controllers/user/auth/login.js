const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const userModel = require('../../../models/user/users.model');

exports.login = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { username, password, fcmToken } = req.body;
        username = username ? username.trim() : '';
        password = password ? password.trim() : '';

        if (!username || !password) {
            return responseManager.badrequest({ message: 'Username (email or mobile number) and password are required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const UserModel = primary.model(constants.MODELS.users, userModel);

        const user = await UserModel.findOne({
            $or: [
                { email: username.toLowerCase() },
                { mobileNumber: username }
            ]
        }).lean();

        if (!user) return responseManager.badrequest({ message: 'Invalid credentials' }, res);
        if (user.status === false) return responseManager.badrequest({ message: 'Account is deactivated' }, res);

        const decryptedPassword = await helper.passwordDecryptor(user.password);
        if (decryptedPassword !== password) return responseManager.badrequest({ message: 'Invalid credentials' }, res);

        const token = await helper.generateAccessToken({ userId: user._id.toString() });

        if (fcmToken) {
            await UserModel.findByIdAndUpdate(user._id, { fcmToken: fcmToken });
        }

        const userData = { ...user };
        delete userData.password;

        return responseManager.onSuccess('User login successful', { token, user: userData }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
