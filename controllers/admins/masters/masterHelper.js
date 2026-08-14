const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const mongoose = require('mongoose');

exports.saveMaster = async (modelName, schema, label, req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { id, name, description, code } = req.body;
        name = name ? name.trim() : '';
        description = description ? description.trim() : '';
        code = code ? code.trim() : '';

        if (!name || name.length < 2 || name.length > 100) {
            return responseManager.badrequest({ message: 'Name is required (2 to 100 characters)' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const MasterModel = primary.model(modelName, schema);

        const dupQuery = {
            name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        };
        if (id && mongoose.Types.ObjectId.isValid(id)) {
            dupQuery._id = { $ne: new mongoose.Types.ObjectId(id) };
        }

        const existing = await MasterModel.findOne(dupQuery).lean();
        if (existing) {
            return responseManager.badrequest({ message: `${label} with name '${name}' already exists!` }, res);
        }

        const adminId = req.token?.adminId && mongoose.Types.ObjectId.isValid(req.token.adminId)
            ? new mongoose.Types.ObjectId(req.token.adminId) : null;

        if (id && mongoose.Types.ObjectId.isValid(id)) {
            const existingItem = await MasterModel.findById(id).lean();
            if (!existingItem) {
                return responseManager.badrequest({ message: `${label} record not found` }, res);
            }

            const updateObj = {
                name,
                description,
                updatedAtTimestamp: Date.now(),
                updatedBy: adminId
            };
            if (code !== undefined) updateObj.code = code;

            const updated = await MasterModel.findByIdAndUpdate(id, updateObj, { new: true }).lean();
            return responseManager.onSuccess(`${label} updated successfully`, updated, res);
        } else {
            const createObj = {
                name,
                description,
                status: true,
                createdAtTimestamp: Date.now(),
                updatedAtTimestamp: Date.now(),
                createdBy: adminId,
                updatedBy: adminId
            };
            if (code) createObj.code = code;

            const created = await MasterModel.create(createObj);
            return responseManager.onSuccess(`${label} created successfully`, created, res);
        }
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.getOneMaster = async (modelName, schema, label, req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid record ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const MasterModel = primary.model(modelName, schema);
        const item = await MasterModel.findById(id).lean();

        if (!item) {
            return responseManager.badrequest({ message: `${label} record not found` }, res);
        }

        return responseManager.onSuccess(`${label} record fetched successfully`, item, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.listWithPagination = async (modelName, schema, label, req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        let { page, limit, search, status } = req.body;
        page = parseInt(page) || 1;
        limit = parseInt(limit) || 10;
        if (page < 1) page = 1;
        if (limit < 1 || limit > 100) limit = 10;

        const query = {};
        if (search && search.trim() !== '') {
            query.name = { $regex: search.trim(), $options: 'i' };
        }
        if (status !== undefined && status !== null && status !== '' && status !== 'all') {
            query.status = status === true || status === 'true';
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const MasterModel = primary.model(modelName, schema);

        const options = {
            page,
            limit,
            sort: { createdAtTimestamp: -1 },
            lean: true
        };

        const result = await MasterModel.paginate(query, options);
        return responseManager.onSuccess(`${label} paginated list fetched successfully`, result, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.listWithoutPagination = async (modelName, schema, label, req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const MasterModel = primary.model(modelName, schema);
        const list = await MasterModel.find({ status: true }).sort({ name: 1 }).lean();

        return responseManager.onSuccess(`${label} active list fetched successfully`, list, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.changeStatus = async (modelName, schema, label, req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const { id, status } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid record ID is required' }, res);
        }
        if (typeof status !== 'boolean') {
            return responseManager.badrequest({ message: 'Status must be boolean (true/false)' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const MasterModel = primary.model(modelName, schema);

        const updated = await MasterModel.findByIdAndUpdate(id, {
            status,
            updatedAtTimestamp: Date.now(),
            updatedBy: req.token?.adminId ? new mongoose.Types.ObjectId(req.token.adminId) : null
        }, { new: true }).lean();

        if (!updated) {
            return responseManager.badrequest({ message: `${label} record not found` }, res);
        }

        return responseManager.onSuccess(`${label} status updated to ${status ? 'Active' : 'Inactive'} successfully`, updated, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};

exports.deleteMaster = async (modelName, schema, label, req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
        const { id } = req.body;
        if (!id || !mongoose.Types.ObjectId.isValid(id)) {
            return responseManager.badrequest({ message: 'Valid record ID is required' }, res);
        }

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);
        const MasterModel = primary.model(modelName, schema);

        const deleted = await MasterModel.findByIdAndDelete(id);
        if (!deleted) {
            return responseManager.badrequest({ message: `${label} record not found` }, res);
        }

        return responseManager.onSuccess(`${label} record deleted successfully`, deleted, res);
    } catch (error) {
        return responseManager.onError(error, res);
    }
};
