require('dotenv').config();
const mongoose = require('mongoose');
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');
const helper = require('../utilities/helper');

const adminsModel = require('../models/admin/admins.model');
const rolesModel = require('../models/role/roles.model');
const publishersModel = require('../models/publisher/publishers.model');
const publisherTypesModel = require('../models/masters/publisher_types.model');
const organizationTypesModel = require('../models/masters/organization_types.model');
const designationsModel = require('../models/masters/designations.model');

async function resetCredentials() {
    try {
        console.log('⏳ Connecting to MongoDB...');
        await new Promise((resolve) => {
            if (mongoConnection.readyState === 1) {
                resolve();
            } else {
                mongoConnection.once('open', resolve);
            }
        });

        const primary = mongoConnection.useDb(constants.DEFAULT_DB);

        const Roles     = primary.model(constants.MODELS.roles, rolesModel);
        const Admins    = primary.model(constants.MODELS.admins, adminsModel);
        const Publishers = primary.model(constants.MODELS.publishers, publishersModel);
        const PublisherTypes = primary.model(constants.MODELS.publisher_types, publisherTypesModel);
        const OrgTypes  = primary.model(constants.MODELS.organization_types, organizationTypesModel);
        const Desigs    = primary.model(constants.MODELS.designations, designationsModel);

        const timestamp = Date.now();

        // ─── 1. RESET ADMIN ────────────────────────────────────────────────
        console.log('\n🔧 Resetting Admin credentials...');

        let role = await Roles.findOne({ name: 'Super Admin' });
        if (!role) {
            role = await Roles.create({
                name: 'Super Admin', status: true,
                permissions: [
                    { displayname: 'Admins', collectionName: 'admins', insert: true, update: true, delete: true, view: true },
                    { displayname: 'Role & Permissions', collectionName: 'roles', insert: true, update: true, delete: true, view: true },
                ],
                createdAtTimestamp: timestamp, updatedAtTimestamp: timestamp,
                createdBy: null, updatedBy: null, ismaster: true
            });
            console.log('✅ Super Admin Role created:', role._id);
        }

        const adminUsername = 'Khushi_Times';
        const adminPassword = 'khushitimes';
        const encryptedAdminPass = await helper.passwordEncryptor(adminPassword);

        let admin = await Admins.findOne({ login_username: adminUsername });
        if (!admin) {
            admin = await Admins.create({
                profile: '', name: 'Khushi Times Admin',
                country_code: '+91', mobile: '9737080195',
                country_wise_contact: {}, email: 'khushitimes@gmail.com',
                roleid: role._id, login_username: adminUsername,
                login_password: encryptedAdminPass, fcm_token: '',
                channelID: `9737080195_${role._id.toString().toUpperCase()}`,
                status: true, email_verified: true, is_pinset: true,
                lastsentotp: '', lastsentotptimestamp: 0,
                createdAtTimestamp: timestamp, updatedAtTimestamp: timestamp,
                createdBy: null, updatedBy: null, ismaster: true
            });
            console.log('✅ Admin created:', adminUsername);
        } else {
            admin.login_password = encryptedAdminPass;
            admin.roleid = role._id;
            admin.status = true;
            admin.updatedAtTimestamp = timestamp;
            await admin.save();
            console.log('✅ Admin password reset:', adminUsername);
        }

        // ─── 2. RESET / CREATE TEST PUBLISHER ──────────────────────────────
        console.log('\n🔧 Resetting Publisher credentials...');

        // Get/create required reference IDs
        let pubType = await PublisherTypes.findOne({});
        if (!pubType) {
            pubType = await PublisherTypes.create({
                name: 'Digital News Portal', code: 'DIGITAL_PORTAL',
                description: 'Online news website', status: true,
                createdAtTimestamp: timestamp, updatedAtTimestamp: timestamp,
            });
        }

        let orgType = await OrgTypes.findOne({});
        if (!orgType) {
            orgType = await OrgTypes.create({
                name: 'Sole Proprietorship', code: 'SOLE_PROP',
                description: 'Single individual ownership', status: true,
                createdAtTimestamp: timestamp, updatedAtTimestamp: timestamp,
            });
        }

        let desig = await Desigs.findOne({});
        if (!desig) {
            desig = await Desigs.create({
                name: 'Publisher & Proprietor', code: 'PROPRIETOR',
                level: 'Executive Leadership', status: true,
                createdAtTimestamp: timestamp, updatedAtTimestamp: timestamp,
            });
        }

        const publisherEmail  = 'publisher@khushitimes.com';
        const publisherPassword = 'publisher123';
        const encryptedPubPass = await helper.passwordEncryptor(publisherPassword);

        let publisher = await Publishers.findOne({ email: publisherEmail });
        if (!publisher) {
            publisher = await Publishers.create({
                fullName: 'Test Publisher',
                email: publisherEmail,
                mobileNumber: '9000000001',
                password: encryptedPubPass,
                publisherType: pubType._id,
                organizationName: 'Khushi Times Media',
                publicationName: 'Khushi Times',
                organizationType: orgType._id,
                address: '123, Test Street, Ahmedabad',
                pincode: '380001',
                authorizedPersonName: 'Test Publisher',
                designation: desig._id,
                authorizedMobile: '9000000001',
                authorizedEmail: publisherEmail,
                termsAccepted: true,
                privacyPolicyAccepted: true,
                informationConfirmed: true,
                status: 'APPROVED',
                createdAtTimestamp: timestamp,
                updatedAtTimestamp: timestamp,
            });
            console.log('✅ Publisher created:', publisherEmail);
        } else {
            publisher.password = encryptedPubPass;
            publisher.status = 'APPROVED';
            publisher.updatedAtTimestamp = timestamp;
            await publisher.save();
            console.log('✅ Publisher password reset:', publisherEmail);
        }

        // ─── SUMMARY ───────────────────────────────────────────────────────
        console.log('\n╔══════════════════════════════════════════╗');
        console.log('║         CREDENTIAL RESET COMPLETE        ║');
        console.log('╠══════════════════════════════════════════╣');
        console.log('║  ADMIN                                   ║');
        console.log(`║  Username : ${adminUsername.padEnd(28)}║`);
        console.log(`║  Password : ${adminPassword.padEnd(28)}║`);
        console.log('╠══════════════════════════════════════════╣');
        console.log('║  PUBLISHER                               ║');
        console.log(`║  Email    : ${publisherEmail.padEnd(28)}║`);
        console.log(`║  Password : ${publisherPassword.padEnd(28)}║`);
        console.log('╚══════════════════════════════════════════╝');

        process.exit(0);
    } catch (err) {
        console.error('❌ Error:', err);
        process.exit(1);
    }
}

resetCredentials();
