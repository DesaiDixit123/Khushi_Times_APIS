let response = require('./response.manager');
let jwt = require("jsonwebtoken");
const axios = require("axios");
var CryptoJS = require("crypto-js");
const mongoose = require("mongoose");
const allowedContentTypes = require("./content-types").allowedContentTypes;

exports.getFileType = (mimeType) => {
    let filteredData = allowedContentTypes.filter((element) => {
        return element.mimeType == mimeType;
    });
    return filteredData.length > 0 ? filteredData[0].fName : "";
}


exports.generateAccessToken = async (userData) => {
    return jwt.sign(
        userData,
        process.env.WEB_LOGIN_AUTH_SECRET,
        { expiresIn: "7d" }  
    );
};

exports.authenticateToken = async (req, res, next) => {
    const bearerHeader = req.headers['authorization'];
    if (typeof bearerHeader !== 'undefined') {
        const bearer = bearerHeader.split(' ');
        const token = bearer[1];
        jwt.verify(token, process.env.WEB_LOGIN_AUTH_SECRET, async (err, auth) => {
            if (err) {
                return response.unauthorisedRequest(res);
            } else {
                req.token = auth;

                if (auth.userId) {
                    const User = require("../models/user/users.model");
                    const constants = require("./constants");
                    const mongoConnection = require("./connections");
                    let primary = mongoConnection.useDb(constants.DEFAULT_DB);
                    const userModel = primary.model(constants.MODELS.users, User);
                    const user = await userModel.findById(auth.userId).select("status").lean();
                    if (!user || user.status === false) return response.unauthorisedRequest(res);
                } else if (auth.adminId) {
                    const Admin = require("../models/admin/admins.model");
                    const constants = require("./constants");
                    const mongoConnection = require("./connections");
                    let primary = mongoConnection.useDb(constants.DEFAULT_DB);
                    const adminModel = primary.model(constants.MODELS.admins, Admin);
                    const admin = await adminModel.findById(auth.adminId).select("status").lean();
                    if (!admin || admin.status === false) return response.unauthorisedRequest(res);
                } else if (auth.publisherId) {
                    const Publisher = require("../models/publisher/publishers.model");
                    const constants = require("./constants");
                    const mongoConnection = require("./connections");
                    let primary = mongoConnection.useDb(constants.DEFAULT_DB);
                    const publisherModel = primary.model(constants.MODELS.publishers, Publisher);
                    const publisher = await publisherModel.findById(auth.publisherId).select("status").lean();
                    if (!publisher || publisher.status === 'REJECTED') return response.unauthorisedRequest(res);
                    req.publisher = publisher;
                } else if (auth.driverId) {
                    const Driver = require("../models/drivers.model");
                    const driverModel = mongoose.model("drivers", Driver);
                    const driver = await driverModel.findById(auth.driverId).select("is_deleted status").lean();
                    if (!driver || driver.is_deleted || driver.status === false) return response.unauthorisedRequest(res);
                } else if (auth.vendorId) {
                    const Vendor = require("../models/vendors.model");
                    const vendorModel = mongoose.model("vendors", Vendor);
                    const vendor = await vendorModel.findById(auth.vendorId).select("is_deleted status").lean();
                    if (!vendor || vendor.is_deleted || vendor.status === false) return response.unauthorisedRequest(res);
                } else {
                    return response.unauthorisedRequest(res);
                }

                next();
            }
        });
    } else {
        return response.unauthorisedRequest(res);
    }
};

exports.optionalAuthenticateToken = async (req, res, next) => {
    const bearerHeader = req.headers['authorization'];
    if (typeof bearerHeader !== 'undefined') {
        const bearer = bearerHeader.split(' ');
        const token = bearer[1];
        if (token) {
            jwt.verify(token, process.env.WEB_LOGIN_AUTH_SECRET, async (err, auth) => {
                if (!err && auth) {
                    req.token = auth;
                }
                next();
            });
            return;
        }
    }
    next();
};
exports.makeid = async (length) => {
    var result = '';
    var characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    var charactersLength = characters.length;
    for (var i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
};
exports.generateotp = async (length) => {
    var result = '';
    var characters = '0123456789';
    var charactersLength = characters.length;
    for (var i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
};
exports.passwordDecryptor = async (passwordKeyDecrypt) => {
    try {
        if (!passwordKeyDecrypt) return "";
        var decLayer1 = CryptoJS.TripleDES.decrypt(passwordKeyDecrypt, process.env.PASSWORD_ENCRYPTION_SECRET);
        var deciphertext1 = decLayer1.toString(CryptoJS.enc.Utf8);
        if (!deciphertext1) return passwordKeyDecrypt;
        var decLayer2 = CryptoJS.DES.decrypt(deciphertext1, process.env.PASSWORD_ENCRYPTION_SECRET);
        var deciphertext2 = decLayer2.toString(CryptoJS.enc.Utf8);
        if (!deciphertext2) return passwordKeyDecrypt;
        var decLayer3 = CryptoJS.AES.decrypt(deciphertext2, process.env.PASSWORD_ENCRYPTION_SECRET);
        var finalDecPassword = decLayer3.toString(CryptoJS.enc.Utf8);
        return finalDecPassword || passwordKeyDecrypt;
    } catch (err) {
        return passwordKeyDecrypt || "";
    }
};
exports.passwordEncryptor = async (passwordKeyEncrypt) => {
    try {
        var encLayer1 = CryptoJS.AES.encrypt(passwordKeyEncrypt, process.env.PASSWORD_ENCRYPTION_SECRET).toString();
        var encLayer2 = CryptoJS.DES.encrypt(encLayer1, process.env.PASSWORD_ENCRYPTION_SECRET).toString();
        var finalEncPassword = CryptoJS.TripleDES.encrypt(encLayer2, process.env.PASSWORD_ENCRYPTION_SECRET).toString();
        return finalEncPassword;
    } catch (err) {
        throw err;
    }
};
exports.generatebookingId = async (bookingid) => {
    let currentDate = new Date();
    let day = currentDate.getDate().toString();
    let month = (currentDate.getMonth() + 1).toString();
    let year = currentDate.getFullYear().toString();
    function rendomgenerate(length) {
        var result = '';
        var characters = '0123456789';
        var charactersLength = characters.length;
        for (var i = 0; i < length; i++) {
            result += characters.charAt(Math.floor(Math.random() * charactersLength));
        }
        return result;
    }
    let randomNumber = rendomgenerate(4);
    let resid = 'KC' + randomNumber.toString() + year + day + month + bookingid.toString();
    return resid;
}

exports.stripHtml = (html) => {
    if (!html) return "";
    let text = html.toString();

    
    text = text.replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6]|section|article|header|footer|aside|blockquote|pre)>/gi, '\n')
        .replace(/<(p|div|li|h[1-6]|section|article|header|footer|aside|blockquote|pre)[^>]*>/gi, '\n');

    
    text = text.replace(/<[^>]*>?/gm, '');

    
    text = text.replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");

    
    text = text.replace(/\n\s*\n/g, '\n\n')  
        .replace(/[ \t]+/g, ' ')       
        .trim();

    return text;
};




