const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const initiateCtrl = require('../../controllers/publisher/purchase/initiate');
const verifyCtrl = require('../../controllers/publisher/purchase/verify');
const getactiveCtrl = require('../../controllers/publisher/purchase/getactive');
const listPaginatedCtrl = require('../../controllers/publisher/purchase/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/publisher/purchase/listwithoutpagination');

router.post('/initiate', helper.authenticateToken, initiateCtrl.initiate);
router.post('/verify', helper.authenticateToken, verifyCtrl.verify);
router.get('/active', helper.authenticateToken, getactiveCtrl.getactive);
router.post('/active', helper.authenticateToken, getactiveCtrl.getactive);
router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);

module.exports = router;
