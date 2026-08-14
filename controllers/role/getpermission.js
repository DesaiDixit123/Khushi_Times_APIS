const mongoConnection = require('../../utilities/connections');
const responseManager = require('../../utilities/response.manager');
const constants = require('../../utilities/constants');
const config = require('../../utilities/config');
const adminsModel = require('../../models/admin/admins.model');
const rolesModel = require('../../models/role/roles.model');
const mongoose = require('mongoose');
const async = require('async');
exports.getpermission = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.token && mongoose.Types.ObjectId.isValid(req.token.adminId)) {
        let primary = mongoConnection.useDb(constants.DEFAULT_DB);
        let adminData = await primary.model(constants.MODELS.admins, adminsModel).findById(req.token.adminId).lean();
        if (adminData && adminData != null && adminData.status === true) {
            // Fetch role permissions from database
            let roleData = null;
            if (adminData.roleid && mongoose.Types.ObjectId.isValid(adminData.roleid)) {
                roleData = await primary.model(constants.MODELS.roles, rolesModel).findById(adminData.roleid).lean();
            }

            let finalpermission = [];
            async.forEachSeries(config.adminCollections, (permission, next_permission) => {
                // Default values
                let obj = {
                    displayname: permission.text,
                    collectionName: permission.value,
                    insert: false,
                    update: false,
                    delete: false,
                    view: false
                };

                // If role exists and has permissions, check for this collection
                if (roleData && roleData.permissions && Array.isArray(roleData.permissions)) {
                    let rolePermission = roleData.permissions.find(p => p.collectionName === permission.value);
                    if (rolePermission) {
                        obj.insert = rolePermission.insert === true;
                        obj.update = rolePermission.update === true;
                        obj.delete = rolePermission.delete === true;
                        obj.view = rolePermission.view === true;
                    }
                }

                finalpermission.push(obj);
                next_permission();
            }, () => {
                return responseManager.onSuccess('Permission details...', finalpermission, res);
            });
        } else {
            return responseManager.unauthorisedRequest(res);
        }
    } else {
        return responseManager.unauthorisedRequest(res);
    }
};