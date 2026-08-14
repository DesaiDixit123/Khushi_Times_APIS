const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listPaginatedCtrl = require('../../controllers/admins/epaper/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/admins/epaper/listwithoutpagination');
const getoneCtrl = require('../../controllers/admins/epaper/getone');
const updatePriceCtrl = require('../../controllers/admins/epaper/updateprice');
const changeStatusCtrl = require('../../controllers/admins/epaper/changestatus');
const generateCtrl = require('../../controllers/admins/epaper/generate');
const analyticsCtrl = require('../../controllers/admins/epaper/analytics');

router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.post('/updateprice', helper.authenticateToken, updatePriceCtrl.updateprice);
router.post('/changestatus', helper.authenticateToken, changeStatusCtrl.changestatus);
router.post('/generate', helper.authenticateToken, generateCtrl.generate);
router.get('/analytics', helper.authenticateToken, analyticsCtrl.analytics);
router.post('/analytics', helper.authenticateToken, analyticsCtrl.analytics);

module.exports = router;
