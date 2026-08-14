const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listPaginatedCtrl = require('../../controllers/user/epaper/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/user/epaper/listwithoutpagination');
const getoneCtrl = require('../../controllers/user/epaper/getone');
const purchaseInitiateCtrl = require('../../controllers/user/epaper/purchase/initiate');
const purchaseVerifyCtrl = require('../../controllers/user/epaper/purchase/verify');
const downloadCtrl = require('../../controllers/user/epaper/download');
const myPurchasesCtrl = require('../../controllers/user/epaper/mypurchases');

router.post('/listwithpagination', listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.optionalAuthenticateToken, getoneCtrl.getone);

router.post('/purchase/initiate', helper.authenticateToken, purchaseInitiateCtrl.initiate);
router.post('/purchase/verify', helper.authenticateToken, purchaseVerifyCtrl.verify);

router.post('/download', helper.authenticateToken, downloadCtrl.download);
router.post('/mypurchases', helper.authenticateToken, myPurchasesCtrl.mypurchases);

module.exports = router;
