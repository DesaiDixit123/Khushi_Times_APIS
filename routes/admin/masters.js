const express = require('express');
const router = express.Router();
const helper = require('../../utilities/helper');

const masterTypes = [
    'publisher_types',
    'organization_types',
    'languages',
    'news_categories',
    'coverage_types',
    'designations',
    'package_features'
];

masterTypes.forEach(masterType => {
    // Standard URL slug formatting (e.g. publisher-types, organization-types)
    const slug = masterType.replace(/_/g, '-');
    const saveCtrl = require(`../../controllers/admins/masters/${masterType}/save`);
    const getoneCtrl = require(`../../controllers/admins/masters/${masterType}/getone`);
    const listPaginatedCtrl = require(`../../controllers/admins/masters/${masterType}/listwithpagination`);
    const listWithoutPaginatedCtrl = require(`../../controllers/admins/masters/${masterType}/listwithoutpagination`);
    const changeStatusCtrl = require(`../../controllers/admins/masters/${masterType}/changestatus`);
    const deleteCtrl = require(`../../controllers/admins/masters/${masterType}/delete`);

    // Public / Dropdown active listing
    router.get(`/${slug}/active`, listWithoutPaginatedCtrl.listwithoutpagination);
    router.post(`/${slug}/active`, listWithoutPaginatedCtrl.listwithoutpagination);

    // Admin endpoints
    router.post(`/${slug}/save`, helper.authenticateToken, saveCtrl.save);
    router.post(`/${slug}/getone`, helper.authenticateToken, getoneCtrl.getone);
    router.post(`/${slug}/listwithpagination`, helper.authenticateToken, listPaginatedCtrl.listwithpagination);
    router.post(`/${slug}/listwithoutpagination`, helper.authenticateToken, listWithoutPaginatedCtrl.listwithoutpagination);
    router.post(`/${slug}/change`, helper.authenticateToken, changeStatusCtrl.changestatus);
    router.post(`/${slug}/delete`, helper.authenticateToken, deleteCtrl.delete);
});

module.exports = router;
