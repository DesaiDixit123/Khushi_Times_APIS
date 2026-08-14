require('dotenv').config();
const mongoose = require('mongoose');
const mongoConnection = require('../utilities/connections');
const constants = require('../utilities/constants');
const helper = require('../utilities/helper');
const adminsModel = require('../models/admin/admins.model');
const rolesModel = require('../models/role/roles.model');

async function seedAdminAndRole() {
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
        const Roles = primary.model(constants.MODELS.roles, rolesModel);
        const Admins = primary.model(constants.MODELS.admins, adminsModel);

        const timestamp = Date.now();

        // 1. Check or Create Super Admin Role
        let role = await Roles.findOne({ name: 'Super Admin' });
        if (!role) {
            role = await Roles.create({
                name: 'Super Admin',
                status: true,
                permissions: [
                    { displayname: 'Admins', collectionName: 'admins', insert: true, update: true, delete: true, view: true },
                    { displayname: 'Role & Permissions', collectionName: 'roles', insert: true, update: true, delete: true, view: true },
                    { displayname: 'Temples', collectionName: 'temples', insert: true, update: true, delete: true, view: true },
                    { displayname: 'Live Darshans', collectionName: 'livedarshans', insert: true, update: true, delete: true, view: true },
                    { displayname: 'Yatra Management', collectionName: 'yatras', insert: true, update: true, delete: true, view: true }
                ],
                createdAtTimestamp: timestamp,
                updatedAtTimestamp: timestamp,
                createdBy: null,
                updatedBy: null,
                ismaster: true
            });
            console.log('✅ Super Admin Role created successfully with ID:', role._id);
        } else {
            console.log('ℹ️ Super Admin Role already exists with ID:', role._id);
        }

        // 2. Encrypt Password for Admin
        const username = 'Khushi_Times';
        const rawPassword = 'khushitimes';
        const encryptedPassword = await helper.passwordEncryptor(rawPassword);

        // 3. Check or Create Admin User
        let admin = await Admins.findOne({ login_username: username });
        if (!admin) {
            admin = await Admins.create({
                profile: '',
                name: 'Khushi Times Admin',
                country_code: '+91',
                mobile: '9737080195',
                country_wise_contact: {},
                email: 'khushitimes@gmail.com',
                roleid: role._id,
                login_username: username,
                login_password: encryptedPassword,
                fcm_token: '',
                channelID: `9737080195_${role._id.toString().toUpperCase()}`,
                status: true,
                email_verified: true,
                is_pinset: true,
                lastsentotp: '',
                lastsentotptimestamp: 0,
                createdAtTimestamp: timestamp,
                updatedAtTimestamp: timestamp,
                createdBy: null,
                updatedBy: null,
                ismaster: true
            });
            console.log('✅ Admin User created successfully with username:', username);
        } else {
            admin.roleid = role._id;
            admin.login_password = encryptedPassword;
            admin.status = true;
            admin.updatedAtTimestamp = timestamp;
            await admin.save();
            console.log('✅ Admin User updated successfully with username:', username);
        }

        console.log('🎉 Seeding completed successfully!');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error during seeding:', err);
        process.exit(1);
    }
}

seedAdminAndRole();
