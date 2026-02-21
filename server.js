const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Set up static files pointing to public folder
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/uploads');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// API Route: Submit Complaint
app.post('/api/complaints', upload.single('photo'), (req, res) => {
    const { place_name, district_name, pincode, area, reason, suggestion } = req.body;
    const photo_path = req.file ? '/uploads/' + req.file.filename : null;
    const complaintId = uuidv4();
    const currentTime = new Date().toISOString();

    const sql = `INSERT INTO complaints (id, place_name, district_name, pincode, area, reason, photo_path, suggestion, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    db.run(sql, [complaintId, place_name, district_name, pincode, area, reason, photo_path, suggestion, currentTime], function (err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Failed to create complaint' });
        }
        res.json({ success: true, trackingId: complaintId });
    });
});

// API Route: Get All Complaints
app.get('/api/complaints', (req, res) => {
    const location = req.query.location;
    let sql = `SELECT * FROM complaints`;
    let params = [];

    if (location) {
        sql += ` WHERE district_name = ?`;
        params.push(location);
    }
    sql += ` ORDER BY created_at DESC`;

    db.all(sql, params, (err, rows) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Failed to retrieve complaints' });
        }
        res.json({ success: true, data: rows });
    });
});

// API Route: Track Complaint (by ID) - legacy, could be removed or kept
app.get('/api/complaints/:id', (req, res) => {
    const complaintId = req.params.id;
    const sql = `SELECT * FROM complaints WHERE id = ?`;
    db.get(sql, [complaintId], (err, row) => {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Failed to retrieve complaint' });
        }
        if (!row) {
            return res.status(404).json({ error: 'Complaint not found' });
        }
        res.json({ success: true, data: row });
    });
});

// API Route: Update Complaint
app.put('/api/complaints/:id', (req, res) => {
    const complaintId = req.params.id;
    const { reason, suggestion } = req.body;

    // Allow updating reason and suggestion for simple edit
    const sql = `UPDATE complaints SET reason = ?, suggestion = ? WHERE id = ?`;
    db.run(sql, [reason, suggestion, complaintId], function (err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Failed to update complaint' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Complaint not found' });
        }
        res.json({ success: true, message: 'Complaint updated' });
    });
});

// API Route: Delete Complaint
app.delete('/api/complaints/:id', (req, res) => {
    const complaintId = req.params.id;
    const sql = `DELETE FROM complaints WHERE id = ?`;
    db.run(sql, [complaintId], function (err) {
        if (err) {
            console.error(err.message);
            return res.status(500).json({ error: 'Failed to delete complaint' });
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Complaint not found' });
        }
        res.json({ success: true, message: 'Complaint deleted' });
    });
});

// Provide an index.html as the root fallback
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
