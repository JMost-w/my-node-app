// models/student.js
const GROUP_RE = /^[A-ZА-Я]{2,5}-\d{2}-\d{2}$/;

function validate(data, { partial = false } = {}) {
    const errors = [];
    if (!partial || data.name !== undefined) {
        if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 100)
            errors.push('name: от 2 до 100 символов');
    }
    if (!partial || data.group_name !== undefined) {
        if (typeof data.group_name !== 'string' || !GROUP_RE.test(data.group_name))
            errors.push('group_name: формат ББМО-XX-XX');
    }
    if (!partial || data.course !== undefined) {
        if (!Number.isInteger(data.course) || data.course < 1 || data.course > 4)
            errors.push('course: целое от 1 до 4');
    }
    if (data.grade !== undefined && data.grade !== null) {
        const g = Number(data.grade);
        if (isNaN(g) || g < 0 || g > 5) errors.push('grade: от 0 до 5 или null');
    }
    if (data.email !== undefined) {
        if (typeof data.email !== 'string' || !/^[^@]+@[^@]+$/.test(data.email))
            errors.push('email: неверный формат');
    }
    return errors;
}

module.exports = { validate };