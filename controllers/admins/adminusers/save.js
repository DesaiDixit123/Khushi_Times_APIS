const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const config = require('../../../utilities/config');
const helper = require('../../../utilities/helper');
const adminsModel = require('../../../models/admin/admins.model');
const rolesModel = require('../../../models/role/roles.model');
const LocalUploader = require("../../../utilities/localUploader");
const allowedContentTypes = require('../../../utilities/content-types');
const mongoose = require('mongoose');
exports.saveadminuser = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    var { adminuserid, roleid, name, country_code, mobile, country_wise_contact, email, login_username, login_password } = req.body;
    
    // ✅ NORMALIZE INPUTS (Remove whitespace, lowercase email)
    email = email ? email.trim().toLowerCase() : '';
    mobile = mobile ? mobile.trim().replace(/\s+/g, '') : '';
    login_username = login_username ? login_username.trim() : '';
    if (req.token && mongoose.Types.ObjectId.isValid(req.token.adminId)) {
        let primary = mongoConnection.useDb(constants.DEFAULT_DB);
        let adminData = await primary.model(constants.MODELS.admins, adminsModel).findById(req.token.adminId).lean();

        console.log("➡ Files received:", req.files);
        console.log("➡ Body received:", req.body);
        
        // ✅ VALIDATE ADMIN DATA
        if (!adminData || adminData == null) {
            return res.status(401).json({
                isSuccess: false,
                status: 401,
                message: "Admin not found",
                data: null
            });
        }
        
        if (adminData.status !== true) {
            return res.status(401).json({
                isSuccess: false,
                status: 401,
                message: "Admin account is inactive",
                data: null
            });
        }
        
        // ✅ VALIDATE ROLE ID EXISTS
        if (!adminData.roleid || !mongoose.Types.ObjectId.isValid(adminData.roleid)) {
            return res.status(403).json({
                isSuccess: false,
                status: 403,
                message: "Admin role is not assigned or invalid. Please contact administrator.",
                data: null
            });
        }
            
        if (roleid && roleid != null && roleid != undefined && roleid.trim() != '' && mongoose.Types.ObjectId.isValid(roleid)) {
                if (name && name.trim() != '' && name != null && name != undefined) {
                    if (country_code && country_code.trim() != '' && country_code != null && country_code != undefined) {
                        if (mobile && mobile.trim() != '' && mobile != null && mobile != undefined && ((country_code != '+91' && mobile.length >= 7) || (country_code == '+91' && mobile.length == 10))) {
                            if (email && email.trim() != '' && email != null && email != undefined && /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(email)) {
                                if (login_username && login_username.trim() != '' && login_username != null && login_username != undefined) {
                                    let isUpdating = (adminuserid && adminuserid != null && adminuserid != undefined && adminuserid.trim() != '' && mongoose.Types.ObjectId.isValid(adminuserid));
                                    if (isUpdating || (login_password && login_password.trim() != '')) {
                                        let enPass = (login_password && login_password.trim() != '') ? await helper.passwordEncryptor(login_password) : null;
                                        country_wise_contact = (country_wise_contact) ? (typeof country_wise_contact === 'string' ? JSON.parse(country_wise_contact) : country_wise_contact) : {};
                                        if (isUpdating) {
                                            // ✅ CHECK PERMISSION FOR UPDATE
                                            let havepermission = false;
                                            
                                            // First check if admin is master (bypass permission check)
                                            if (adminData.ismaster === true) {
                                                // Master admin has full access
                                                console.log("✅ Master admin detected - bypassing permission check");
                                                havepermission = true;
                                            } else {
                                                // Check role-based permissions
                                                let roleData = await primary.model(constants.MODELS.roles, rolesModel).findById(adminData.roleid).lean();
                                                
                                                if (!roleData || roleData.status !== true) {
                                                    console.log("❌ Role not found or inactive:", adminData.roleid);
                                                    return res.status(403).json({
                                                        isSuccess: false,
                                                        status: 403,
                                                        message: "Your role is not active or not found. Please contact administrator.",
                                                        data: null
                                                    });
                                                }
                                                
                                                // Check if role has 'admins' permission entry
                                                let adminsPermission = roleData.permissions?.find(p => p.collectionName === 'admins');
                                                
                                                if (!adminsPermission) {
                                                    console.log("❌ Role does not have 'admins' permission entry. Role:", roleData.name, "Permissions:", roleData.permissions);
                                                    return res.status(403).json({
                                                        isSuccess: false,
                                                        status: 403,
                                                        message: "Your role does not have admin management permissions. Please contact administrator to update your role permissions.",
                                                        data: null
                                                    });
                                                }
                                                
                                                if (adminsPermission.update !== true) {
                                                    console.log("❌ Role does not have update permission for admins. Role:", roleData.name, "Permission:", adminsPermission);
                                                    return res.status(403).json({
                                                        isSuccess: false,
                                                        status: 403,
                                                        message: "You don't have permission to update admin users. Please contact administrator.",
                                                        data: null
                                                    });
                                                }
                                                
                                                console.log("✅ Permission check passed for role:", roleData.name);
                                                havepermission = true;
                                            }
                                            
                                            if (havepermission === true) {
                                                let mainadmindata = await primary.model(constants.MODELS.admins, adminsModel).findById(adminuserid).lean();
                                                if (mainadmindata) {
                                                        // ✅ DUPLICATE CHECK FOR UPDATE (Exclude current record)
                                                        // Normalize email in query for case-insensitive comparison
                                                        let checkexisting = await primary.model(constants.MODELS.admins, adminsModel).findOne({
                                                            $and: [
                                                                { _id: { $ne: new mongoose.Types.ObjectId(adminuserid) } },
                                                                { status: { $ne: false } }, // Exclude inactive/deleted records
                                                                {
                                                                    $or: [
                                                                        { mobile: mobile },
                                                                        { email: { $regex: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }, // Case-insensitive email match
                                                                        { login_username: login_username }
                                                                    ]
                                                                }
                                                            ]
                                                        }).lean();
                                                        
                                                        if (checkexisting) {
                                                            console.log("❌ Duplicate admin found:", {
                                                                existingId: checkexisting._id,
                                                                existingEmail: checkexisting.email,
                                                                existingMobile: checkexisting.mobile,
                                                                existingUsername: checkexisting.login_username,
                                                                newEmail: email,
                                                                newMobile: mobile,
                                                                newUsername: login_username
                                                            });
                                                            return responseManager.badrequest({ message: 'Admin user already exist with identical email or mobile number ...!' }, res);
                                                        }
                                                        
                                                        // ✅ NO DUPLICATE - PROCEED WITH UPDATE
                                                            if (req.file) {
                                                                if (req.file.mimetype) {
                                                                    if (allowedContentTypes.imagearray.includes(req.file.mimetype)) {
                                                                        let filesizeinMb = parseFloat(parseFloat(req.file.size) / 1048576);
                                                                        if (filesizeinMb <= 5) {
                                                                            let uploadResult = await LocalUploader.saveFile(req.file, req.file.mimetype, 'profile');
                                                                            let obj = {
                                                                                profile: uploadResult.data.Key,
                                                                                name: name,
                                                                                country_code: country_code,
                                                                                mobile: mobile,
                                                                                country_wise_contact: (country_wise_contact && typeof country_wise_contact === 'object') ? country_wise_contact : {},
                                                                                email: email,
                                                                                roleid: new mongoose.Types.ObjectId(roleid),
                                                                                login_username: login_username,
                                                                                login_password: enPass || mainadmindata.login_password,
                                                                                channelID: mobile.toString() + '_' + adminuserid.toString().toUpperCase(),
                                                                                updatedAtTimestamp: Date.now(),
                                                                                updatedBy: new mongoose.Types.ObjectId(req.token.adminId),
                                                                            };
                                                                            await primary.model(constants.MODELS.admins, adminsModel).findByIdAndUpdate(adminuserid, obj);
                                                                            let adminuserdataresponse = await primary.model(constants.MODELS.admins, adminsModel).findById(adminuserid).populate([
                                                                                { path: 'roleid', model: primary.model(constants.MODELS.roles, rolesModel), select: "name" },
                                                                                { path: 'createdBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" },
                                                                                { path: 'updatedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" }
                                                                            ]).lean();
                                                                            return responseManager.onSuccess('Admin user updated successfully!', adminuserdataresponse, res);
                                                                        } else {
                                                                            return responseManager.badrequest({ message: 'file must be less then or equal 5 MB, please try again...!' }, res);
                                                                        }
                                                                    } else {
                                                                        return responseManager.badrequest({ message: 'Please upload valid file for profile, allowed files are photos...!' }, res);
                                                                    }
                                                                } else {
                                                                    return responseManager.badrequest({ message: 'Please upload valid file for profile...!' }, res);
                                                                }
                                                            } else {
                                                                let obj = {
                                                                    name: name,
                                                                    country_code: country_code,
                                                                    mobile: mobile,
                                                                    country_wise_contact: (country_wise_contact && typeof country_wise_contact === 'object') ? country_wise_contact : {},
                                                                    email: email,
                                                                    roleid: new mongoose.Types.ObjectId(roleid),
                                                                    login_username: login_username,
                                                                    login_password: enPass || mainadmindata.login_password,
                                                                    channelID: mobile.toString() + '_' + adminuserid.toString().toUpperCase(),
                                                                    updatedAtTimestamp: Date.now(),
                                                                    updatedBy: new mongoose.Types.ObjectId(req.token.adminId),
                                                                };
                                                                await primary.model(constants.MODELS.admins, adminsModel).findByIdAndUpdate(adminuserid, obj);
                                                                let adminuserdataresponse = await primary.model(constants.MODELS.admins, adminsModel).findById(adminuserid).populate([
                                                                    { path: 'roleid', model: primary.model(constants.MODELS.roles, rolesModel), select: "name" },
                                                                    { path: 'createdBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" },
                                                                    { path: 'updatedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" }
                                                                ]).lean();
                                                                return responseManager.onSuccess('Admin user updated successfully!', adminuserdataresponse, res);
                                                            }
                                                } else {
                                                    return responseManager.badrequest({ message: 'Invalid Admin user ID to update user data ...!' }, res);
                                                }
                                            } else {
                                                // ✅ STANDARDIZED PERMISSION DENIED RESPONSE
                                                return res.status(403).json({
                                                    isSuccess: false,
                                                    status: 403,
                                                    message: "You don't have permission to update admin users",
                                                    data: null
                                                });
                                            }
                                        } else {
                                            // ✅ CHECK PERMISSION FOR INSERT
                                            let havepermission = false;
                                            
                                            // First check if admin is master (bypass permission check)
                                            if (adminData.ismaster === true) {
                                                // Master admin has full access
                                                console.log("✅ Master admin detected - bypassing permission check");
                                                havepermission = true;
                                            } else {
                                                // Check role-based permissions
                                                let roleData = await primary.model(constants.MODELS.roles, rolesModel).findById(adminData.roleid).lean();
                                                
                                                if (!roleData || roleData.status !== true) {
                                                    console.log("❌ Role not found or inactive:", adminData.roleid);
                                                    return res.status(403).json({
                                                        isSuccess: false,
                                                        status: 403,
                                                        message: "Your role is not active or not found. Please contact administrator.",
                                                        data: null
                                                    });
                                                }
                                                
                                                // Check if role has 'admins' permission entry
                                                let adminsPermission = roleData.permissions?.find(p => p.collectionName === 'admins');
                                                
                                                if (!adminsPermission) {
                                                    console.log("❌ Role does not have 'admins' permission entry. Role:", roleData.name, "Permissions:", roleData.permissions);
                                                    return res.status(403).json({
                                                        isSuccess: false,
                                                        status: 403,
                                                        message: "Your role does not have admin management permissions. Please contact administrator to update your role permissions.",
                                                        data: null
                                                    });
                                                }
                                                
                                                if (adminsPermission.insert !== true) {
                                                    console.log("❌ Role does not have insert permission for admins. Role:", roleData.name, "Permission:", adminsPermission);
                                                    return res.status(403).json({
                                                        isSuccess: false,
                                                        status: 403,
                                                        message: "You don't have permission to create admin users. Please contact administrator.",
                                                        data: null
                                                    });
                                                }
                                                
                                                console.log("✅ Permission check passed for role:", roleData.name);
                                                havepermission = true;
                                            }
                                            
                                            if (havepermission === true) {
                                                // ✅ DUPLICATE CHECK FOR CREATE (Check all active records)
                                                // Normalize email in query for case-insensitive comparison
                                                let checkexisting = await primary.model(constants.MODELS.admins, adminsModel).findOne({
                                                    $and: [
                                                        { status: { $ne: false } }, // Exclude inactive/deleted records
                                                        {
                                                            $or: [
                                                                { mobile: mobile },
                                                                { email: { $regex: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }, // Case-insensitive email match
                                                                { login_username: login_username }
                                                            ]
                                                        }
                                                    ]
                                                }).lean();
                                                
                                                if (checkexisting) {
                                                    console.log("❌ Duplicate admin found:", {
                                                        existingId: checkexisting._id,
                                                        existingEmail: checkexisting.email,
                                                        existingMobile: checkexisting.mobile,
                                                        existingUsername: checkexisting.login_username,
                                                        newEmail: email,
                                                        newMobile: mobile,
                                                        newUsername: login_username
                                                    });
                                                    return responseManager.badrequest({ message: 'Admin user already exist with identical email or mobile number...!' }, res);
                                                }
                                                
                                                // ✅ NO DUPLICATE - PROCEED WITH CREATE
                                                    if (req.file) {
                                                        if (req.file.mimetype) {
                                                            if (allowedContentTypes.imagearray.includes(req.file.mimetype)) {
                                                                let filesizeinMb = parseFloat(parseFloat(req.file.size) / 1048576);
                                                                if (filesizeinMb <= 5) {
                                                                    let uploadResult = await LocalUploader.saveFile(req.file, req.file.mimetype, 'profile');
                                                                    let obj = {
                                                                        profile: uploadResult.data.Key,
                                                                        name: name,
                                                                        country_code: country_code,
                                                                        mobile: mobile,
                                                                        country_wise_contact: (country_wise_contact && typeof country_wise_contact === 'object') ? country_wise_contact : {},
                                                                        email: email,
                                                                        roleid: new mongoose.Types.ObjectId(roleid),
                                                                        login_username: login_username,
                                                                        login_password: enPass,
                                                                        email_verified: false,
                                                                        is_pinset: false,
                                                                        lastsentotp: '',
                                                                        lastsentotptimestamp: 0,
                                                                        fcm_token: '',
                                                                        channelID: '',
                                                                        status: true,
                                                                        createdAtTimestamp: Date.now(),
                                                                        updatedAtTimestamp: Date.now(),
                                                                        createdBy: new mongoose.Types.ObjectId(req.token.adminId),
                                                                        updatedBy: new mongoose.Types.ObjectId(req.token.adminId),
                                                                    };
                                                                    let adminuserdata = await primary.model(constants.MODELS.admins, adminsModel).create(obj);
                                                                    await primary.model(constants.MODELS.admins, adminsModel).findByIdAndUpdate(adminuserdata._id, { channelID: adminuserdata.mobile.toString() + '_' + adminuserdata._id.toString().toUpperCase() });
                                                                    let adminuserdataresponse = await primary.model(constants.MODELS.admins, adminsModel).findById(adminuserdata._id).populate([
                                                                        { path: 'roleid', model: primary.model(constants.MODELS.roles, rolesModel), select: "name" },
                                                                        { path: 'createdBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" },
                                                                        { path: 'updatedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" }
                                                                    ]).lean();
                                                                    return responseManager.onSuccess('Admin user created successfully!', adminuserdataresponse, res);
                                                                } else {
                                                                    return responseManager.badrequest({ message: 'file must be less then or equal 5 MB, please try again...!' }, res);
                                                                }
                                                            } else {
                                                                return responseManager.badrequest({ message: 'Please upload valid file for profile, allowed files are photo...!' }, res);
                                                            }
                                                        } else {
                                                            return responseManager.badrequest({ message: 'Please upload valid file for profile...!' }, res);
                                                        }
                                                    } else {
                                                        let obj = {
                                                            name: name,
                                                            country_code: country_code,
                                                            mobile: mobile,
                                                            country_wise_contact: (country_wise_contact && typeof country_wise_contact === 'object') ? country_wise_contact : {},
                                                            email: email,
                                                            roleid: new mongoose.Types.ObjectId(roleid),
                                                            login_username: login_username,
                                                            login_password: enPass,
                                                            email_verified: false,
                                                            is_pinset: false,
                                                            lastsentotp: '',
                                                            lastsentotptimestamp: 0,
                                                            fcm_token: '',
                                                            channelID: '',
                                                            status: true,
                                                            createdAtTimestamp: Date.now(),
                                                            updatedAtTimestamp: Date.now(),
                                                            createdBy: new mongoose.Types.ObjectId(req.token.adminId),
                                                            updatedBy: new mongoose.Types.ObjectId(req.token.adminId),
                                                        };
                                                        let adminuserdata = await primary.model(constants.MODELS.admins, adminsModel).create(obj);
                                                        await primary.model(constants.MODELS.admins, adminsModel).findByIdAndUpdate(adminuserdata._id, { channelID: adminuserdata.mobile.toString() + '_' + adminuserdata._id.toString().toUpperCase() });
                                                        let adminuserdataresponse = await primary.model(constants.MODELS.admins, adminsModel).findById(adminuserdata._id).populate([
                                                            { path: 'roleid', model: primary.model(constants.MODELS.roles, rolesModel), select: "name" },
                                                            { path: 'createdBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" },
                                                            { path: 'updatedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" }
                                                        ]).lean();
                                                        return responseManager.onSuccess('Admin user created successfully!', adminuserdataresponse, res);
                                                    }
                                            } else {
                                                // ✅ STANDARDIZED PERMISSION DENIED RESPONSE
                                                return res.status(403).json({
                                                    isSuccess: false,
                                                    status: 403,
                                                    message: "You don't have permission to create admin users",
                                                    data: null
                                                });
                                            }
                                        }
                                    } else {
                                        return responseManager.badrequest({ message: 'Invalid login password, Please provide valid login password and try again...!' }, res);
                                    }
                                } else {
                                    return responseManager.badrequest({ message: 'Invalid login username, Please provide valid login username and try again...!' }, res);
                                }
                            } else {
                                return responseManager.badrequest({ message: 'Invalid email ID to create or update admin, Please provide valid email and try again...!' }, res);
                            }
                        } else {
                            return responseManager.badrequest({ message: 'Invalid mobile number to create or update admin, Please provide valid number and try again...!' }, res);
                        }
                    } else {
                        return responseManager.badrequest({ message: 'Invalid country code to create or update admin ...!' }, res);
                    }
                } else {
                    return responseManager.badrequest({ message: 'Invalid name for admin, Please provide valid name and try again...!' }, res);
                }
            } else {
                return responseManager.badrequest({ message: 'Invalid role ID to create or update admin ...!' }, res);
            }
    } else {
        return res.status(401).json({
            isSuccess: false,
            status: 401,
            message: "Unauthorized access. Valid admin token is required",
            data: null
        });
    }
};