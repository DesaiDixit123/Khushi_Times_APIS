const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const userModel = require('../../../models/user/users.model');

function isValidEmail(email) {
    return /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(email);
}

exports.register = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { fullName, email, mobileNumber, password, confirmPassword, fcmToken } = req.body;
        fullName = fullName ? fullName.trim() : '';
        email = email ? email.trim().toLowerCase() : '';
        mobileNumber = mobileNumber ? mobileNumber.trim().replace(/\s+/g, '') : '';
        password = password ? password.trim() : '';
        confirmPassword = confirmPassword ? confirmPassword.trim() : '';

        if (!fullName || fullName.length < 2) return responseManager.badrequest({ message: 'Full Name is required (minimum 2 characters)' }, res);
        if (!email || !isValidEmail(email)) return responseManager.badrequest({ message: 'Valid email address is required' }, res);
        if (!mobileNumber || mobileNumber.length < 7 || mobileNumber.length > 15) return responseManager.badrequest({ message: 'Valid mobile number is required' }, res);
        if (!password || password.length < 6) return responseManager.badrequest({ message: 'Password is required (minimum 6 characters)' }, res);
        if (password !== confirmPassword) return responseManager.badrequest({ message: 'Password and Confirm Password do not match' }, res);

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const UserModel = primary.model(constants.MODELS.users, userModel);

        const existingUser = await UserModel.findOne({
            $or: [{ email: email }, { mobileNumber: mobileNumber }]
        }).lean();

        if (existingUser) {
            return responseManager.badrequest({ message: 'User with this email or mobile number already exists' }, res);
        }

        const encryptedPassword = await helper.passwordEncryptor(password);

        const createObj = {
            fullName,
            email,
            mobileNumber,
            password: encryptedPassword,
            profilePic: '',
            fcmToken: fcmToken ? fcmToken.trim() : '',
            status: true,
            createdAtTimestamp: Date.now(),
            updatedAtTimestamp: Date.now()
        };

        const newUser = await UserModel.create(createObj);
        const token = await helper.generateAccessToken({ userId: newUser._id.toString() });

        const result = newUser.toObject();
        delete result.password;

        return responseManager.onSuccess('User account registered successfully', { token, user: result }, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
