const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const listWithoutPaginatedCtrl = require('../../controllers/publisher/package/listwithoutpagination');
const getoneCtrl = require('../../controllers/publisher/package/getone');

router.get('/available', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/available', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);

module.exports = router;
