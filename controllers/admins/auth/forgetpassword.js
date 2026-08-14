const mongoConnection = require('../../../utilities/connections');
const responseManager = require('../../../utilities/response.manager');
const constants = require('../../../utilities/constants');
const helper = require('../../../utilities/helper');
const adminsModel = require('../../../models/admin/admins.model');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');

exports.forgetpassword = async (req, res) => {
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    res.setHeader('Access-Control-Allow-Origin', '*');

    try {
        const { email } = req.body;

        // Validate email
        if (
            email &&
            email.trim() !== '' &&
            email !== null &&
            email !== undefined &&
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(email)
        ) {
            let primary = mongoConnection.useDb(constants.DEFAULT_DB);

            // Find admin
            let adminData = await primary
                .model(constants.MODELS.admins, adminsModel)
                .findOne({ email: email })
                .lean();

            // Check admin exists and is active
            if (
                adminData &&
                adminData !== null &&
                adminData.status === true
            ) {

                // Generate OTP
                let otp = await helper.generateotp(6);

                console.log(
                    "Generated OTP for admin forgetpassword:",
                    otp
                );

                // Update OTP in database
                await primary
                    .model(constants.MODELS.admins, adminsModel)
                    .findByIdAndUpdate(
                        adminData._id,
                        {
                            lastsentotp: otp,
                            lastsentotptimestamp: Date.now()
                        }
                    );

                // Create mail transporter
                let mailTransporter = nodemailer.createTransport({
                    service: 'gmail',
                    auth: {
                        user: process.env.EMAIL,
                        pass: process.env.PASSWORD
                    }
                });

                // Mail details
                let mailDetails = {
                    from: process.env.EMAIL,
                    to: email,
                    subject: 'OTP For Forget Password',
                    text: `Your OTP For Forget Password Is: ${otp}`
                };

                // Send OTP email
                mailTransporter.sendMail(
                    mailDetails,
                    function (error, data) {

                        if (error) {
                            console.log(
                                "Forget password OTP email error:",
                                error
                            );

                            return responseManager.onError(
                                error,
                                res
                            );
                        } else {

                            return responseManager.onSuccess(
                                'OTP sent successfully...',
                                {
                                    is_pinset:
                                        adminData.is_pinset || false,
                                    email_verified:
                                        adminData.email_verified,
                                    otp: otp
                                },
                                res
                            );
                        }
                    }
                );

            } else {

                return responseManager.badrequest(
                    {
                        message:
                            'Invalid email to forgot password, Please provide valid email and try again...!'
                    },
                    res
                );
            }

        } else {

            return responseManager.badrequest(
                {
                    message:
                        'Invalid email to forgot password, Please provide valid email and try again...!'
                },
                res
            );
        }

    } catch (error) {

        console.log(
            "Forget password error:",
            error
        );

        return responseManager.onError(
            error,
            res
        );
    }
};