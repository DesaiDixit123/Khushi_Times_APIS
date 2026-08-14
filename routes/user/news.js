const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const latestPaginatedCtrl = require('../../controllers/user/news/latestwithpagination');
const latestWithoutPaginatedCtrl = require('../../controllers/user/news/latestwithoutpagination');
const trendingCtrl = require('../../controllers/user/news/trendingwithpagination');
const nearbyCtrl = require('../../controllers/user/news/nearbywithpagination');
const byCategoryCtrl = require('../../controllers/user/news/bycategorywithpagination');
const byLanguageCtrl = require('../../controllers/user/news/bylanguagewithpagination');
const getoneCtrl = require('../../controllers/user/news/getone');

router.post('/latestwithpagination', latestPaginatedCtrl.latestwithpagination);
router.post('/latestwithoutpagination', latestWithoutPaginatedCtrl.latestwithoutpagination);
router.post('/trendingwithpagination', trendingCtrl.trendingwithpagination);
router.post('/nearbywithpagination', nearbyCtrl.nearbywithpagination);
router.post('/bycategorywithpagination', byCategoryCtrl.bycategorywithpagination);
router.post('/bylanguagewithpagination', byLanguageCtrl.bylanguagewithpagination);
router.post('/getone', helper.optionalAuthenticateToken, getoneCtrl.getone);

module.exports = router;
