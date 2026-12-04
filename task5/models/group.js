// models/group.js
function validate(data) {
    const errors = [];
    if (typeof data.name !== 'string' || data.name.trim().length < 2)
        errors.push('name: минимум 2 символа');
    return errors;
}
module.exports = { validate };