import bcrypt from 'bcryptjs';

const sel = 10;

export function crypt() {
    async function hashPassword(password: string): Promise<string> {
        return await bcrypt.hash(password, sel);
    }

    async function verifyPassword(password: string, hash: string): Promise<boolean> {
        return await bcrypt.compare(password, hash);
    }

    return { hashPassword, verifyPassword };
};