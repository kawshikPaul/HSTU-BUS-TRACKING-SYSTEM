const mysql = require('mysql2');

// MySQL এর সাথে connection pool তৈরি
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Promise ভিত্তিক ব্যবহার করার জন্য
const db = pool.promise();

module.exports = db;