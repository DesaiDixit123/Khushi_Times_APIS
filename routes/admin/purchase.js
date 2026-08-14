const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listPaginatedCtrl = require('../../controllers/admins/purchase/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/admins/purchase/listwithoutpagination');
const getoneCtrl = require('../../controllers/admins/purchase/getone');
const deleteCtrl = require('../../controllers/admins/purchase/delete');

router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.post('/delete', helper.authenticateToken, deleteCtrl.delete);

module.exports = router;
