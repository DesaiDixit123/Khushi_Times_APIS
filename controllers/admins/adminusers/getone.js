const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const config = require('../../../utilities/config');
const helper = require('../../../utilities/helper');
const adminsModel = require('../../../models/admin/admins.model');
const rolesModel = require('../../../models/role/roles.model');
const mongoose = require('mongoose');
exports.getoneadminuser = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    
    // ✅ SAFE REQUEST BODY 
    const body = req.body || {};
    const { adminuserid } = body;
    
    if (req.token && mongoose.Types.ObjectId.isValid(req.token.adminId)) {
        let primary = mongoConnection.useDb(constants.DEFAULT_DB);
        let adminData = await primary.model(constants.MODELS.admins, adminsModel).findById(req.token.adminId).lean();
        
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
        
        // ✅ CHECK PERMISSION FOR VIEW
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
            
            if (adminsPermission.view !== true) {
                console.log("❌ Role does not have view permission for admins. Role:", roleData.name, "Permission:", adminsPermission);
                return res.status(403).json({
                    isSuccess: false,
                    status: 403,
                    message: "You don't have permission to view admin users. Please contact administrator.",
                    data: null
                });
            }
            
            console.log("✅ Permission check passed for role:", roleData.name);
            havepermission = true;
        }
        
        if (havepermission === true) {
            // ✅ VALIDATE ADMIN USER ID
            const adminUserIdStr = adminuserid ? String(adminuserid).trim() : '';
            if (adminUserIdStr !== '' && mongoose.Types.ObjectId.isValid(adminUserIdStr)) {
                let adminuser = await primary.model(constants.MODELS.admins, adminsModel).findById(adminUserIdStr).populate([
                    { path: 'roleid', model: primary.model(constants.MODELS.roles, rolesModel), select: "name" },
                    { path: 'createdBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" },
                    { path: 'updatedBy', model: primary.model(constants.MODELS.admins, adminsModel), select: "name email mobile" }
                ]).lean();
                
                if (!adminuser) {
                    return responseManager.badrequest({ message: 'Admin user not found with the provided ID...!' }, res);
                }
                
                adminuser.login_password = await helper.passwordDecryptor(adminuser.login_password);
                return responseManager.onSuccess('Admin Users Data !', adminuser, res);
            } else {
                return responseManager.badrequest({ message: 'Invalid Admin User ID to get user data, Please provide valid admin id and try again...!' }, res);
            }
        } else {
            // ✅ STANDARDIZED PERMISSION DENIED RESPONSE
            return res.status(403).json({
                isSuccess: false,
                status: 403,
                message: "You don't have permission to view admin users",
                data: null
            });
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