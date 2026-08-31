require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./config/db');

async function createAdmin() {
    const name = 'Admin User';
    const email = 'admin@bus.com';
    const plainPassword = 'admin123';
    const role = 'admin';

    try {
        const hashedPassword = await bcrypt.hash(plainPassword, 10);

        const [result] = await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, role]
        );

        console.log('✅ Admin user created successfully!');
        console.log('Email:', email);
        console.log('Password:', plainPassword);
        process.exit();

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit();
    }
}

createAdmin();