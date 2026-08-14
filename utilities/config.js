const _ = require("lodash");
const constants = require('./constants');
const mongoConnection = require('./connections');
var roleModel = require('../models/role/roles.model');

let adminCollections = [
    { text: 'Admins', value: 'admins' },
    { text: 'Role & Permissions', value: 'roles' },
   
];

async function getPermission(roleID, modelName, permissionType) {
    let primary = mongoConnection.useDb(constants.DEFAULT_DB);
    let result = await primary.model(constants.MODELS.roles, roleModel).findById(roleID).lean();
    if (result) {
        if (result.ismaster === true) {
            return true;
        }
        if (result.status && result.status == true) {
            let finalpermission = _.filter(result.permissions, { 'collectionName': modelName });
            if (finalpermission.length === 1) {
                let perm = finalpermission[0];
                if (permissionType === "view") return perm.view === true;
                if (permissionType === "insert") return perm.insert === true;
                if (permissionType === "update") return perm.update === true;
                if (permissionType === "delete") return perm.delete === true;
                return false;
            } else {
                return false;
            }
        } else {
            return false;
        }
    } else {
        return false;
    }
};

module.exports = { getPermission, adminCollections };
