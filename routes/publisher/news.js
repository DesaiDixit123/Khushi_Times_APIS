const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const saveCtrl = require('../../controllers/publisher/news/save');
const getoneCtrl = require('../../controllers/publisher/news/getone');
const listPaginatedCtrl = require('../../controllers/publisher/news/listwithpagination');
const listWithoutPaginatedCtrl = require('../../controllers/publisher/news/listwithoutpagination');
const submitCtrl = require('../../controllers/publisher/news/submit');
const deleteCtrl = require('../../controllers/publisher/news/delete');
const analyticsCtrl = require('../../controllers/publisher/news/analytics');

router.post('/save', helper.authenticateToken, saveCtrl.save);
router.post('/getone', helper.authenticateToken, getoneCtrl.getone);
router.post('/listwithpagination', helper.authenticateToken, listPaginatedCtrl.listwithpagination);
router.post('/listwithoutpagination', helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
router.post('/submit', helper.authenticateToken, submitCtrl.submit);
router.post('/delete', helper.authenticateToken, deleteCtrl.delete);
router.get('/analytics', helper.authenticateToken, analyticsCtrl.analytics);
router.post('/analytics', helper.authenticateToken, analyticsCtrl.analytics);

module.exports = router;
