const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'access_secret_change_me';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh_secret_change_me';
const ACCESS_EXPIRES = process.env.ACCESS_EXPIRES || '15m';
const REFRESH_EXPIRES = process.env.REFRESH_EXPIRES || '7d';

function log(msg) {
    console.log(`[${new Date().toISOString().slice(0, 19).replace('T', ' ')}] [AUTH] ${msg}`);
}

function generateTokens(user) {
    const payload = { userId: user._id.toString(), email: user.email, role: user.role };
    const accessToken = jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES, algorithm: 'HS256' });
    const refreshToken = jwt.sign({ userId: user._id.toString() }, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES });
    return { accessToken, refreshToken };
}

module.exports = {
    async register({ name, email, password }) {
        log(`Регистрация: ${email}`);
        const existing = await User.findByEmail(email);
        if (existing) { const e = new Error('Email already exists'); e.status = 409; throw e; }

        const passwordHash = bcrypt.hashSync(password, 10);
        const user = await User.create({ name, email, passwordHash, role: 'user' });

        const tokens = generateTokens(user);
        await User.update(user._id.toString(), { refreshToken: tokens.refreshToken });
        return { user: { userId: user._id.toString(), email: user.email }, ...tokens };
    },

    async login({ email, password }) {
        log(`Попытка входа: ${email}`);
        const user = await User.findByEmail(email);
        if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
            log(`Неудачный вход: ${email}`);
            const e = new Error('Invalid credentials'); e.status = 401; throw e;
        }

        const tokens = generateTokens(user);
        await User.update(user._id.toString(), { refreshToken: tokens.refreshToken });
        log(`Успешный вход: ${email}`);
        return { ...tokens, expiresIn: 900 };
    },

    async refresh(token) {
        try {
            const payload = jwt.verify(token, REFRESH_SECRET);
            const user = await User.findById(payload.userId);
            if (!user || user.refreshToken !== token) {
                const e = new Error('Invalid refresh token'); e.status = 401; throw e;
            }
            const tokens = generateTokens(user);
            await User.update(user._id.toString(), { refreshToken: tokens.refreshToken });
            return tokens;
        } catch (err) {
            if (err.status) throw err;
            const e = new Error('Invalid or expired refresh token'); e.status = 401; throw e;
        }
    },

    async logout(userId) {
        log(`Выход: ${userId}`);
        await User.update(userId, { refreshToken: null });
    }
};