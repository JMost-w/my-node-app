const bcrypt = require('bcryptjs');

describe('UserService (unit)', () => {
    test('bcrypt хэширует пароль', () => {
        const hash = bcrypt.hashSync('secret123', 10);
        expect(hash).not.toBe('secret123');
        expect(bcrypt.compareSync('secret123', hash)).toBe(true);
    });
});