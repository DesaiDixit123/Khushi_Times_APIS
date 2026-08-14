const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listPaginatedCtrl = require('../../controllers/admins/purchase/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/admins/purchase/listwithoutpagination');
const getoneCtrl = require('../../controllers/admins/purchase/getone');

router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);

module.exports = router;
