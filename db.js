const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        createTable();
    }
});

function createTable() {
    db.run(`CREATE TABLE IF NOT EXISTS complaints (
        id TEXT PRIMARY KEY,
        place_name TEXT NOT NULL,
        district_name TEXT NOT NULL,
        pincode TEXT NOT NULL,
        area TEXT NOT NULL,
        reason TEXT NOT NULL,
        photo_path TEXT,
        suggestion TEXT,
        status TEXT DEFAULT 'Pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) {
            console.error('Error creating table', err.message);
        } else {
            console.log('Complaints table ready.');
        }
    });
}

module.exports = db;
