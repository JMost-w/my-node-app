// services/userService.js
const User = require('../models/user');

function ts() {
    return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

function log(...args) {
    console.log(`[${ts()}] [SERVICE]`, ...args);
}

// Имитация отправки email
async function sendWelcomeEmail(email) {
    await new Promise(r => setTimeout(r, 50));
    log(`Email отправлен: ${email}`);
}

module.exports = {
    async list() {
        log('Получение списка пользователей');
        return User.findAll();
    },

    async getById(id) {
        log(`Поиск пользователя по ID: ${id}`);
        const user = await User.findById(id);
        if (!user) {
            const e = new Error('User not found'); e.status = 404; throw e;
        }
        return user;
    },

    async create(data) {
        log(`Создание пользователя: ${data.email}`);

        // Проверка уникальности email
        log('Проверка уникальности email');
        const existing = await User.findByEmail(data.email);
        if (existing) {
            log('Email уже существует');
            const e = new Error('Email already exists'); e.status = 409; throw e;
        }

        const user = await User.create(data);
        await sendWelcomeEmail(user.email);
        return user;
    },

    async update(id, data) {
        log(`Обновление пользователя: ${id}`);
        if (data.email) {
            const existing = await User.findByEmail(data.email);
            if (existing && existing._id.toString() !== id) {
                log('Email уже существует');
                const e = new Error('Email already exists'); e.status = 409; throw e;
            }
        }
        const user = await User.update(id, data);
        if (!user) {
            const e = new Error('User not found'); e.status = 404; throw e;
        }
        return user;
    },

    async delete(id) {
        log(`Удаление пользователя: ${id}`);
        const ok = await User.delete(id);
        if (!ok) {
            const e = new Error('User not found'); e.status = 404; throw e;
        }
        return { deleted: true, id };
    }
};