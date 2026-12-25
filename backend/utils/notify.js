const pool = require('../config/db');
const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
    if (
        !process.env.SMTP_HOST ||
        !process.env.SMTP_USER ||
        !process.env.SMTP_PASSWORD
    ) {
        return null;
    }

    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: String(process.env.SMTP_SECURE) === 'true',

            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD
            }
        });
    }

    return transporter;
}

async function notify(userId, title, message, link = '') {
    // Always save the in-app notification first.
    await pool.query(
        `INSERT INTO notifications
        (user_id, title, message, link)
        VALUES (?, ?, ?, ?)`,
        [userId, title, message, link]
    );

    const mailer = getTransporter();
    console.log('SendGrid sender:', process.env.EMAIL_FROM);

    // Continue normally if SMTP is not configured.
    if (!mailer) {
        return;
    }

    try {
        const [[user]] = await pool.query(
            'SELECT email, name FROM users WHERE id = ?',
            [userId]
        );

        if (!user || !user.email) {
            return;
        }

        let notificationLink = '';

        if (link) {
            if (/^https?:\/\//i.test(link)) {
                notificationLink = link;
            } else {
                const baseUrl = (
                    process.env.CLIENT_URL || 'http://localhost:3000'
                ).replace(/\/+$/, '');

                notificationLink =
                    baseUrl + '/' + link.replace(/^\/+/, '');
            }
        }

        const textMessage = [
            `Hello ${user.name},`,
            '',
            message,
            '',
            notificationLink
                ? `View details: ${notificationLink}`
                : ''
        ].filter(Boolean).join('\n');

        await mailer.sendMail({
            from: process.env.EMAIL_FROM,
            to: user.email,
            subject: title,
            text: textMessage
        });

        console.log(`Notification email sent to ${user.email}`);

    } catch (error) {
        // Email failure should not break the main application action.
        console.error(
            'SendGrid email delivery failed:',
            error.message
        );
    }
}

module.exports = {
    notify
};
