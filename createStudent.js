require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('./config/db');

async function createStudent() {
    const name = 'Test Student';
    const email = 'student@bus.com';
    const plainPassword = 'student123';
    const role = 'student';

    try {
        const hashedPassword = await bcrypt.hash(plainPassword, 10);

        await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, role]
        );

        console.log('✅ Student user created successfully!');
        console.log('Email:', email);
        console.log('Password:', plainPassword);
        process.exit();

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit();
    }
}

createStudent();