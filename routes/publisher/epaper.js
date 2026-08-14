const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listPaginatedCtrl = require('../../controllers/publisher/epaper/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/publisher/epaper/listwithoutpagination');
const getoneCtrl = require('../../controllers/publisher/epaper/getone');
const analyticsCtrl = require('../../controllers/publisher/epaper/analytics');

router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.get('/analytics', helper.authenticateToken, analyticsCtrl.analytics);
router.post('/analytics', helper.authenticateToken, analyticsCtrl.analytics);

module.exports = router;
