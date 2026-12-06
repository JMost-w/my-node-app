// models/user.js — модель и валидация
const GROUP_RE = /^[A-ZА-Я]{2,5}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(data, { partial = false } = {}) {
    const details = [];

    if (!partial || data.name !== undefined) {
        if (typeof data.name !== 'string' || data.name.trim().length < 2) {
            details.push({ field: 'name', message: 'минимум 2 символа' });
        }
    }
    if (!partial || data.email !== undefined) {
        if (typeof data.email !== 'string' || !EMAIL_RE.test(data.email)) {
            details.push({ field: 'email', message: 'неверный формат' });
        }
    }
    if (!partial || data.group_name !== undefined) {
        if (typeof data.group_name !== 'string' || !GROUP_RE.test(data.group_name)) {
            details.push({ field: 'group_name', message: 'формат ББМО-XX-XX' });
        }
    }
    if (!partial || data.age !== undefined) {
        const a = data.age;
        if (!Number.isInteger(a) || a < 16 || a > 100) {
            details.push({ field: 'age', message: 'целое от 16 до 100' });
        }
    }

    return details;
}

module.exports = { validate };