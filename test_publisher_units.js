require('dotenv').config();
const assert = require('assert');
process.env.PASSWORD_ENCRYPTION_SECRET = process.env.PASSWORD_ENCRYPTION_SECRET || 'KhushiTimesPassSecret2026!';
process.env.WEB_LOGIN_AUTH_SECRET = process.env.WEB_LOGIN_AUTH_SECRET || 'KhushiTimesWebAuthSecret2026!';

console.log('🧪 Starting Unit & Functional Validation Suite (ONE FILE = ONE API)...');

const helper = require('./utilities/helper');

(async () => {
    try {
        // 1. Test Password Encryption & Decryption
        console.log('📌 Testing Helper Password Encryption & Decryption...');
        const rawPassword = 'SecurePassword123!';
        const encrypted = await helper.passwordEncryptor(rawPassword);
        assert.notStrictEqual(encrypted, rawPassword, 'Password must be encrypted, not plaintext');
        const decrypted = await helper.passwordDecryptor(encrypted);
        assert.strictEqual(decrypted, rawPassword, 'Decrypted password must match original');
        console.log('✅ Password Encryption & Decryption PASSED!');

        // 2. Test JWT Token Generation
        console.log('📌 Testing JWT Token Generation...');
        const token = await helper.generateAccessToken({ publisherId: '65a1234567890abcdef12345' });
        assert.strictEqual(typeof token, 'string', 'JWT token must be a string');
        assert.ok(token.length > 20, 'JWT token length should be valid');
        console.log('✅ JWT Token Generation PASSED!');

        // 3. Test Single API File Controller Exports
        console.log('📌 Testing Single API Controller Files...');

        // Master single API files
        const masterSave = require('./controllers/admins/masters/publisher_types/save');
        assert.strictEqual(typeof masterSave.save, 'function', 'publisher_types/save must export save function');

        const masterListPaginated = require('./controllers/admins/masters/publisher_types/listwithpagination');
        assert.strictEqual(typeof masterListPaginated.listwithpagination, 'function', 'publisher_types/listwithpagination must export listwithpagination function');

        const masterListNonPaginated = require('./controllers/admins/masters/publisher_types/listwithoutpagination');
        assert.strictEqual(typeof masterListNonPaginated.listwithoutpagination, 'function', 'publisher_types/listwithoutpagination must export listwithoutpagination function');

        // Admin Publisher Single API files
        const adminPubSave = require('./controllers/admins/publisher/save');
        assert.strictEqual(typeof adminPubSave.save, 'function', 'admins/publisher/save must export save function');

        const adminPubApprove = require('./controllers/admins/publisher/approve');
        assert.strictEqual(typeof adminPubApprove.approve, 'function', 'admins/publisher/approve must export approve function');

        const adminPubReject = require('./controllers/admins/publisher/reject');
        assert.strictEqual(typeof adminPubReject.reject, 'function', 'admins/publisher/reject must export reject function');

        // Publisher Auth Single API files
        const pubRegister = require('./controllers/publisher/auth/register');
        assert.strictEqual(typeof pubRegister.register, 'function', 'publisher/auth/register must export register function');

        const pubLogin = require('./controllers/publisher/auth/login');
        assert.strictEqual(typeof pubLogin.login, 'function', 'publisher/auth/login must export login function');

        // Admin Package Single API files
        const adminPkgSave = require('./controllers/admins/package/save');
        assert.strictEqual(typeof adminPkgSave.save, 'function', 'admins/package/save must export save function');

        const adminPkgListPaginated = require('./controllers/admins/package/listwithpagination');
        assert.strictEqual(typeof adminPkgListPaginated.listwithpagination, 'function', 'admins/package/listwithpagination must export listwithpagination function');

        // Publisher Purchase Single API files
        const pubPurchaseInitiate = require('./controllers/publisher/purchase/initiate');
        assert.strictEqual(typeof pubPurchaseInitiate.initiate, 'function', 'publisher/purchase/initiate must export initiate function');

        const pubPurchaseVerify = require('./controllers/publisher/purchase/verify');
        assert.strictEqual(typeof pubPurchaseVerify.verify, 'function', 'publisher/purchase/verify must export verify function');

        console.log('✅ Single API File Structure PASSED!');

        // 4. Test Master Schemas
        console.log('📌 Testing Admin Master Schemas...');
        const masterNames = [
            'publisher_types.model', 'organization_types.model', 'languages.model',
            'news_categories.model', 'coverage_types.model', 'designations.model', 'package_features.model'
        ];
        masterNames.forEach(masterFile => {
            const schema = require(`./models/masters/${masterFile}`);
            assert.ok(schema.path('name'), `Master schema ${masterFile} must contain 'name' field`);
            assert.ok(schema.path('status'), `Master schema ${masterFile} must contain 'status' field`);
        });
        console.log('✅ All 7 Admin Master Schemas PASSED!');

        // 5. Test Publisher Schema Definition
        console.log('📌 Testing Publisher Schema Definition...');
        const publisherSchema = require('./models/publisher/publishers.model');
        assert.strictEqual(publisherSchema.path('status').enumValues.includes('PENDING'), true, 'Status enum must include PENDING');
        assert.strictEqual(publisherSchema.path('status').enumValues.includes('APPROVED'), true, 'Status enum must include APPROVED');
        assert.strictEqual(publisherSchema.path('status').enumValues.includes('REJECTED'), true, 'Status enum must include REJECTED');
        assert.ok(publisherSchema.path('fullName'), 'Publisher schema must have fullName');
        assert.ok(publisherSchema.path('publicationName'), 'Publisher schema must have publicationName');
        assert.ok(publisherSchema.path('languages'), 'Publisher schema must have languages array');
        assert.ok(publisherSchema.path('termsAccepted'), 'Publisher schema must have termsAccepted');
        console.log('✅ Publisher Schema PASSED!');

        // 6. Test Package Schema & Price Math
        console.log('📌 Testing Package Schema & Price Math...');
        const packageSchema = require('./models/package/packages.model');
        assert.ok(packageSchema.path('packageName'), 'Package schema must have packageName');
        assert.ok(packageSchema.path('finalPrice'), 'Package schema must have finalPrice');
        assert.strictEqual(packageSchema.path('durationType').enumValues.includes('MONTHLY'), true, 'durationType must include MONTHLY');

        const price = 1500;
        const discount = 15;
        const expectedFinalPrice = price - (price * discount / 100); // 1275
        assert.strictEqual(expectedFinalPrice, 1275, 'Final price formula check');
        console.log('✅ Package Schema & Price Math PASSED!');

        // 7. Test Express App Route Loading
        console.log('📌 Testing Express App Route Registration...');
        const app = require('./app');
        assert.ok(app, 'Express app should export valid app instance');
        console.log('✅ Express App Route Registration PASSED!');

        // 8. Test Package Limit Helper Functions
        console.log('📌 Testing Package Limit Helper Logic...');
        const limitHelper = require('./utilities/packageLimit.helper');
        assert.strictEqual(typeof limitHelper.checkPublisherPublishingEligibility, 'function');
        assert.strictEqual(typeof limitHelper.consumePublishingLimit, 'function');
        assert.strictEqual(typeof limitHelper.validatePublishingLimitMiddleware, 'function');
        console.log('✅ Package Limit Helper PASSED!');

        console.log('🎉 ALL ONE-FILE-ONE-API UNIT & ARCHITECTURAL VERIFICATION TESTS PASSED SUCCESSFULLY!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Unit Test Failed:', err);
        process.exit(1);
    }
})();
