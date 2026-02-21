const express = require('express');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('.')); // Serve static files from root folder

// MySQL connection pool
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: '', // Replace with your MySQL password
    database: 'shanto_agro',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};
const pool = mysql.createPool(dbConfig);

// Root route
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// Login
app.post('/api/login', async (req, res) => {
    const { emailOrPhone, password } = req.body;
    try {
        const connection = await pool.getConnection();
        // First check if user exists
        const [userRows] = await connection.execute(
            'SELECT * FROM users WHERE email = ? OR phone = ?',
            [emailOrPhone, emailOrPhone]
        );
        if (userRows.length === 0) {
            res.status(401).json({ success: false, message: 'Invalid email/phone' });
        } else if (userRows[0].password !== password) {
            res.status(401).json({ success: false, message: 'Invalid password' });
        } else {
            res.json({ success: true, user: { id: userRows[0].user_id, role: userRows[0].role } });
        }
        connection.release();
    } catch (err) {
        console.error('Error in /api/login:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Register (Farmer only)
app.post('/api/register', async (req, res) => {
    const { name, email, phone, address, password } = req.body;
    try {
        const connection = await pool.getConnection();
        const [existing] = await connection.execute(
            'SELECT * FROM users WHERE email = ? OR phone = ?',
            [email, phone]
        );
        if (existing.length > 0) {
            res.status(400).json({ success: false, message: 'Email or phone already exists' });
            connection.release();
            return;
        }
        await connection.execute(
            'INSERT INTO users (role, name, email, phone, address, password) VALUES (?, ?, ?, ?, ?, ?)',
            ['farmer', name, email, phone, address, password]
        );
        res.json({ success: true, message: 'Registration successful' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/register:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Contact Admin
app.post('/api/contact', async (req, res) => {
    const { email, phone, message } = req.body;
    try {
        const connection = await pool.getConnection();
        await connection.execute(
            'INSERT INTO contact_messages (email, phone, message, status) VALUES (?, ?, ?, ?)',
            [email, phone, message, 'pending']
        );
        res.json({ success: true, message: 'Message sent to admin' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/contact:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});
// Get Pending Contacts
app.get('/api/pending-contacts', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.execute(
            'SELECT * FROM contact_messages WHERE status = "pending" ORDER BY created_date DESC'
        );
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/pending-contacts:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get Solved Contacts
app.get('/api/solved-contacts', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.execute(
            'SELECT * FROM contact_messages WHERE status = "solved" ORDER BY solved_date DESC'
        );
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/solved-contacts:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Mark Contact as Solved
app.post('/api/solve-contact/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const connection = await pool.getConnection();
        await connection.execute(
            'UPDATE contact_messages SET status = "solved", solved_date = NOW() WHERE id = ?',
            [id]
        );
        res.json({ success: true, message: 'Contact marked as solved' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/solve-contact:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});
// Farmer Dashboard Data
app.get('/api/farmer-dashboard/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const connection = await pool.getConnection();
        const [submissions] = await connection.execute(
            'SELECT COUNT(*) as total, SUM(CASE WHEN status = "accepted" THEN 1 ELSE 0 END) as approved, SUM(CASE WHEN status = "pending" THEN 1 ELSE 0 END) as pending FROM crop_submissions WHERE user_id = ?',
            [userId]
        );
        res.json(submissions[0]);
        connection.release();
    } catch (err) {
        console.error('Error in /api/farmer-dashboard:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Get Crops
app.get('/api/crops', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.execute('SELECT * FROM crops');
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/crops:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Add Crop Submission
app.post('/api/add-crop', async (req, res) => {
    const { userId, cropId, quantity } = req.body;
    try {
        const connection = await pool.getConnection();
        const [crop] = await connection.execute('SELECT buying_price FROM crops WHERE crop_id = ?', [cropId]);
        if (crop.length === 0) {
            res.status(400).json({ success: false, message: 'Invalid crop' });
            connection.release();
            return;
        }
        await connection.execute(
            'INSERT INTO crop_submissions (user_id, crop_id, quantity, buying_price) VALUES (?, ?, ?, ?)',
            [userId, cropId, quantity, crop[0].buying_price]
        );
        res.json({ success: true, message: 'Crop submitted successfully' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/add-crop:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Submission History
app.get('/api/submission-history/:userId', async (req, res) => {
    const { userId } = req.params;
    const { start, end } = req.query;
    try {
        const connection = await pool.getConnection();
        let query = `
            SELECT cs.*, c.crop_name 
            FROM crop_submissions cs 
            JOIN crops c ON cs.crop_id = c.crop_id 
            WHERE cs.user_id = ?
        `;
        const params = [userId];
        if (start && end) {
            query += ' AND cs.submission_date BETWEEN ? AND ?';
            params.push(new Date(start).toISOString().split('T')[0], new Date(end).toISOString().split('T')[0]);
            console.log(`Filtering submission history with start=${params[1]} and end=${params[2]}`);
        }
        query += ' ORDER BY cs.submission_date DESC';
        const [rows] = await connection.execute(query, params);
        console.log(`Submission history query result: ${rows.length} rows`);
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/submission-history:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    }
});

// Admin Dashboard Data
app.get('/api/admin-dashboard', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [totalCrops] = await connection.execute('SELECT COUNT(*) as count FROM crops');
        const [totalFarmers] = await connection.execute('SELECT COUNT(*) as count FROM users WHERE role = "farmer"');
        const [totalExpenses] = await connection.execute('SELECT SUM(amount) as total FROM expenses');
        const [moneyInventory] = await connection.execute('SELECT total_amount FROM money_inventory WHERE inventory_id = 1');
        const [storage] = await connection.execute('SELECT total_storage, used_storage FROM storage WHERE storage_id = 1');
        console.log('Admin dashboard data:', { totalCrops, totalFarmers, totalExpenses, moneyInventory, storage }); // Debug log
        res.json({
            totalCrops: totalCrops[0].count,
            totalFarmers: totalFarmers[0].count,
            totalExpenses: parseFloat(totalExpenses[0].total) || 0,
            moneyInventory: parseFloat(moneyInventory[0]?.total_amount) || 0,
            storage: {
                total_storage: parseFloat(storage[0].total_storage) || 0,
                used_storage: parseFloat(storage[0].used_storage) || 0
            }
        });
        connection.release();
    } catch (err) {
        console.error('Error in /api/admin-dashboard:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});
// Crop Approval Data
app.get('/api/crop-approvals', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        let query = `
            SELECT cs.*, c.crop_name, u.name, u.phone 
            FROM crop_submissions cs 
            JOIN crops c ON cs.crop_id = c.crop_id 
            JOIN users u ON cs.user_id = u.user_id 
            WHERE cs.status = 'pending'
        `;
        const params = [];
        if (req.query.start && req.query.end) {
            query += ' AND cs.submission_date BETWEEN ? AND ?';
            params.push(new Date(req.query.start).toISOString().split('T')[0], new Date(req.query.end).toISOString().split('T')[0]);
            console.log(`Filtering crop approvals with start=${params[0]} and end=${params[1]}`);
        }
        query += ' ORDER BY cs.submission_date DESC';
        const [rows] = await connection.execute(query, params);
        console.log('Crop approvals data:', rows); // Debug log
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/crop-approvals:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});
// Approve/Reject Crop Submission
app.post('/api/crop-approval/:submissionId', async (req, res) => {
    const { submissionId } = req.params;
    const { action } = req.body;
    try {
        const connection = await pool.getConnection();
        const [submission] = await connection.execute('SELECT * FROM crop_submissions WHERE submission_id = ?', [submissionId]);
        if (submission.length === 0) {
            res.status(400).json({ success: false, message: 'Submission not found' });
            connection.release();
            return;
        }
        const { crop_id, quantity, buying_price, user_id } = submission[0];
        if (action === 'accept') {
            const [storage] = await connection.execute('SELECT total_storage, used_storage FROM storage WHERE storage_id = 1');
            const [money] = await connection.execute('SELECT total_amount FROM money_inventory WHERE inventory_id = 1');
            const [crop] = await connection.execute('SELECT crop_name, conversion_ratio FROM crops WHERE crop_id = ?', [crop_id]);
            if (storage.length === 0) {
                res.status(500).json({ success: false, message: 'Storage not initialized' });
                connection.release();
                return;
            }
            if (crop.length === 0) {
                res.status(400).json({ success: false, message: 'Crop not found' });
                connection.release();
                return;
            }
            const conversionRatio = parseFloat(crop[0].conversion_ratio);
            const adjustedQuantity = parseFloat(quantity) * conversionRatio;
            console.log(`Approving submission ${submissionId}: total_storage=${parseFloat(storage[0].total_storage)}, used_storage=${parseFloat(storage[0].used_storage)}, submission_quantity=${parseFloat(quantity)}, conversion_ratio=${conversionRatio}, adjusted_quantity=${adjustedQuantity}, available=${parseFloat(storage[0].total_storage) - parseFloat(storage[0].used_storage)}`);
            if (parseFloat(storage[0].used_storage) + adjustedQuantity > parseFloat(storage[0].total_storage)) {
                res.status(400).json({ success: false, message: `Storage capacity exceeded. Available: ${(parseFloat(storage[0].total_storage) - parseFloat(storage[0].used_storage)).toFixed(2)} kg` });
                connection.release();
                return;
            }
            if (money[0].total_amount < quantity * buying_price) {
                res.status(400).json({ success: false, message: 'Insufficient funds' });
                connection.release();
                return;
            }
            await connection.execute('UPDATE crop_submissions SET status = "accepted" WHERE submission_id = ?', [submissionId]);
            await connection.execute(
                'INSERT INTO purchase_history (submission_id, crop_id, quantity, unit_price, farmer_id) VALUES (?, ?, ?, ?, ?)',
                [submissionId, crop_id, quantity, buying_price, user_id]
            );
            await connection.execute(
                'INSERT INTO crop_storage (crop_id, quantity) VALUES (?, ?) ON DUPLICATE KEY UPDATE quantity = quantity + ?',
                [crop_id, adjustedQuantity, adjustedQuantity]
            );
            await connection.execute(
                'UPDATE storage SET used_storage = used_storage + ? WHERE storage_id = 1',
                [adjustedQuantity]
            );
            const cost = quantity * buying_price;
            const newBalance = money[0].total_amount - cost;
            await connection.execute(
                'UPDATE money_inventory SET total_amount = ? WHERE inventory_id = 1',
                [newBalance]
            );
            await connection.execute(
                'INSERT INTO money_transaction_log (amount, description, action, transaction_date) VALUES (?, ?, ?, NOW())',
                [cost, `Purchase of ${quantity} kg (adjusted to ${adjustedQuantity} kg) crop ID ${crop_id} (${crop[0].crop_name})`, 'remove']
            );
            console.log(`Crop approved: Submission=${submissionId}, Adjusted Quantity=${adjustedQuantity.toFixed(2)}, Cost=${cost.toFixed(2)}, New balance=${newBalance.toFixed(2)}`);
            res.json({ success: true, message: 'Crop approved' });
        } else {
            await connection.execute('UPDATE crop_submissions SET status = "rejected" WHERE submission_id = ?', [submissionId]);
            res.json({ success: true, message: 'Crop rejected' });
        }
        connection.release();
    } catch (err) {
        console.error('Error in /api/crop-approval:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Sell Crop
app.post('/api/sell-crop', async (req, res) => {
    const { cropId, quantity, buyerName, buyerPhone } = req.body;
    try {
        const connection = await pool.getConnection();
        const [crop] = await connection.execute('SELECT crop_name, selling_price, conversion_ratio FROM crops WHERE crop_id = ?', [parseInt(cropId)]);
        if (crop.length === 0) {
            console.log(`Sell crop failed: Invalid crop ID=${cropId}`);
            res.status(400).json({ success: false, message: 'Invalid crop' });
            connection.release();
            return;
        }
        const [cropStorage] = await connection.execute('SELECT quantity FROM crop_storage WHERE crop_id = ?', [parseInt(cropId)]);
        if (cropStorage.length === 0) {
            console.log(`Sell crop failed: No storage entry for crop ID=${cropId}, Crop=${crop[0].crop_name}`);
            res.status(400).json({ success: false, message: 'No storage entry for crop' });
            connection.release();
            return;
        }
        const availableQuantity = parseFloat(cropStorage[0].quantity);
        const requestedQuantity = parseFloat(quantity);
        if (availableQuantity < requestedQuantity) {
            console.log(`Sell crop failed: Insufficient stock for crop ID=${cropId}, Crop=${crop[0].crop_name}, Available=${availableQuantity.toFixed(2)}, Requested=${requestedQuantity.toFixed(2)}`);
            res.status(400).json({ success: false, message: `Insufficient stock. Available: ${availableQuantity.toFixed(2)} kg` });
            connection.release();
            return;
        }
        const totalPrice = requestedQuantity * parseFloat(crop[0].selling_price) * parseFloat(crop[0].conversion_ratio);
        await connection.execute(
            'INSERT INTO sale_history (crop_id, quantity, unit_price, buyer_name, buyer_phone, total_price) VALUES (?, ?, ?, ?, ?, ?)',
            [cropId, quantity, crop[0].selling_price, buyerName, buyerPhone, totalPrice]
        );
        await connection.execute(
            'UPDATE crop_storage SET quantity = quantity - ? WHERE crop_id = ?',
            [quantity, cropId]
        );
        await connection.execute(
            'UPDATE storage SET used_storage = used_storage - ? WHERE storage_id = 1',
            [quantity]
        );
        const [money] = await connection.execute('SELECT total_amount FROM money_inventory WHERE inventory_id = 1');
        const newBalance = parseFloat(money[0].total_amount) + totalPrice;
        await connection.execute(
            'UPDATE money_inventory SET total_amount = ? WHERE inventory_id = 1',
            [newBalance]
        );
        await connection.execute(
            'INSERT INTO money_transaction_log (amount, description, action, transaction_date) VALUES (?, ?, ?, NOW())',
            [totalPrice, `Sale of ${quantity} kg ${crop[0].crop_name} (Crop ${cropId})`, 'add']
        );
        console.log(`Crop sold: Crop=${crop[0].crop_name}, ID=${cropId}, Quantity=${quantity}, Revenue=${totalPrice.toFixed(2)}, New balance=${newBalance.toFixed(2)}`);
        res.json({ success: true, message: 'Crop sold successfully' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/sell-crop:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Add Crop Type
app.post('/api/add-crop-type', async (req, res) => {
    const { cropName, buyingPrice, sellingPrice, conversionRatio } = req.body;
    try {
        const connection = await pool.getConnection();
        const [result] = await connection.execute(
            'INSERT INTO crops (crop_name, buying_price, selling_price, conversion_ratio) VALUES (?, ?, ?, ?)',
            [cropName, buyingPrice, sellingPrice, conversionRatio]
        );
        const newCropId = result.insertId;
        const [storageResult] = await connection.execute(
            'INSERT INTO crop_storage (crop_id, quantity) VALUES (?, 0) ON DUPLICATE KEY UPDATE quantity = quantity',
            [newCropId]
        );
        console.log(`Crop type added: ${cropName}, ID=${newCropId}, Storage initialized with quantity=0`);
        res.json({ success: true, message: 'Crop type added' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/add-crop-type:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update Crop
app.post('/api/update-crop/:cropId', async (req, res) => {
    const { cropId } = req.params;
    const { cropName, buyingPrice, sellingPrice, conversionRatio } = req.body;
    try {
        const connection = await pool.getConnection();
        await connection.execute(
            'UPDATE crops SET crop_name = ?, buying_price = ?, selling_price = ?, conversion_ratio = ? WHERE crop_id = ?',
            [cropName, buyingPrice, sellingPrice, conversionRatio, cropId]
        );
        res.json({ success: true, message: 'Crop updated' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/update-crop:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update Storage
app.post('/api/update-storage', async (req, res) => {
    const { action, amount } = req.body;
    try {
        const connection = await pool.getConnection();
        const [storage] = await connection.execute('SELECT total_storage, used_storage FROM storage WHERE storage_id = 1');
        if (storage.length === 0) {
            res.status(500).json({ success: false, message: 'Storage not initialized' });
            connection.release();
            return;
        }
        if (action === 'increase') {
            await connection.execute(
                'UPDATE storage SET total_storage = total_storage + ? WHERE storage_id = 1',
                [amount]
            );
            console.log(`Storage increased: Amount=${parseFloat(amount).toFixed(2)}, New total_storage=${(parseFloat(storage[0].total_storage) + parseFloat(amount)).toFixed(2)}`);
            res.json({ success: true, message: 'Storage increased' });
        } else if (action === 'decrease') {
            if (parseFloat(storage[0].total_storage) - parseFloat(amount) < parseFloat(storage[0].used_storage)) {
                res.status(400).json({ success: false, message: 'Cannot decrease storage below used amount' });
                connection.release();
                return;
            }
            await connection.execute(
                'UPDATE storage SET total_storage = total_storage - ? WHERE storage_id = 1',
                [amount]
            );
            console.log(`Storage decreased: Amount=${parseFloat(amount).toFixed(2)}, New total_storage=${(parseFloat(storage[0].total_storage) - parseFloat(amount)).toFixed(2)}`);
            res.json({ success: true, message: 'Storage decreased' });
        } else {
            res.status(400).json({ success: false, message: 'Invalid action' });
        }
        connection.release();
    } catch (err) {
        console.error('Error in /api/update-storage:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Update Money Inventory
app.post('/api/update-money', async (req, res) => {
    const { amount, description, action, date } = req.body;
    try {
        const connection = await pool.getConnection();
        const [money] = await connection.execute('SELECT total_amount FROM money_inventory WHERE inventory_id = 1');
        let newBalance;
        if (action === 'add') {
            newBalance = parseFloat(money[0].total_amount) + parseFloat(amount);
            await connection.execute(
                'UPDATE money_inventory SET total_amount = ? WHERE inventory_id = 1',
                [newBalance]
            );
        } else if (action === 'remove') {
            if (money[0].total_amount < amount) {
                res.status(400).json({ success: false, message: 'Insufficient funds' });
                connection.release();
                return;
            }
            newBalance = parseFloat(money[0].total_amount) - parseFloat(amount);
            await connection.execute(
                'UPDATE money_inventory SET total_amount = ? WHERE inventory_id = 1',
                [newBalance]
            );
        }
        const transactionDate = date ? date : null;
        if (transactionDate) {
            await connection.execute(
                'INSERT INTO money_transaction_log (amount, description, action, transaction_date) VALUES (?, ?, ?, ?)',
                [amount, description, action, transactionDate]
            );
        } else {
            await connection.execute(
                'INSERT INTO money_transaction_log (amount, description, action, transaction_date) VALUES (?, ?, ?, NOW())',
                [amount, description, action]
            );
        }
        console.log(`${action.charAt(0).toUpperCase() + action.slice(1)} money: Amount=${parseFloat(amount).toFixed(2)}, Description=${description}, New balance=${newBalance.toFixed(2)}`);
        res.json({ success: true, message: 'Money inventory updated' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/update-money:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Add Expense
app.post('/api/add-expense', async (req, res) => {
    const { title, amount, date } = req.body;
    try {
        const connection = await pool.getConnection();
        const [money] = await connection.execute('SELECT total_amount FROM money_inventory WHERE inventory_id = 1');
        if (money[0].total_amount < amount) {
            res.status(400).json({ success: false, message: 'Insufficient funds' });
            connection.release();
            return;
        }
        await connection.execute(
            'INSERT INTO expenses (title, amount, expense_date) VALUES (?, ?, ?)',
            [title, amount, date]
        );
        const newBalance = money[0].total_amount - amount;
        await connection.execute(
            'UPDATE money_inventory SET total_amount = ? WHERE inventory_id = 1',
            [newBalance]
        );
        await connection.execute(
            'INSERT INTO money_transaction_log (amount, description, action, transaction_date) VALUES (?, ?, ?, ?)',
            [amount, `Expense: ${title}`, 'remove', date]
        );
        console.log(`Expense added: ${title}, Amount=${parseFloat(amount).toFixed(2)}, New balance=${newBalance.toFixed(2)}`);
        res.json({ success: true, message: 'Expense added' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/add-expense:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Expense History
app.get('/api/expense-history', async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const { start, end } = req.query;
        let query = 'SELECT * FROM expenses';
        const params = [];
        if (start && end) {
            query += ' WHERE expense_date BETWEEN ? AND ?';
            params.push(new Date(start).toISOString().split('T')[0], new Date(end).toISOString().split('T')[0]);
            console.log(`Filtering expenses with start=${params[0]} and end=${params[1]}`);
        }
        query += ' ORDER BY expense_date DESC';
        const [rows] = await connection.execute(query, params);
        console.log('Expenses data:', rows);
        res.json(rows);
    } catch (err) {
        console.error('Error in /api/expense-history:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    } finally {
        if (connection) connection.release();
    }
});

// Money Transactions
app.get('/api/money-transactions', async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const { start, end } = req.query;
        let query = 'SELECT * FROM money_transaction_log';
        const params = [];
        if (start && end) {
            query += ' WHERE transaction_date BETWEEN ? AND ?';
            params.push(new Date(start).toISOString().split('T')[0], new Date(end).toISOString().split('T')[0]);
            console.log(`Filtering money transactions with start=${params[0]} and end=${params[1]}`);
        }
        query += ' ORDER BY transaction_date DESC';
        const [rows] = await connection.execute(query, params);
        res.json(rows);
    } catch (err) {
        console.error('Error in /api/money-transactions:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    } finally {
        if (connection) connection.release();
    }
});

// Purchase History
app.get('/api/purchase-history', async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const { start, end } = req.query;
        let query = `
            SELECT ph.*, c.crop_name, u.phone AS farmer_phone 
            FROM purchase_history ph 
            JOIN crops c ON ph.crop_id = c.crop_id 
            JOIN users u ON ph.farmer_id = u.user_id 
        `;
        const params = [];
        if (start && end) {
            query += ' WHERE purchase_date BETWEEN ? AND ?';
            params.push(new Date(start).toISOString().split('T')[0], new Date(end).toISOString().split('T')[0]);
            console.log(`Filtering purchase history with start=${params[0]} and end=${params[1]}`);
        }
        query += ' ORDER BY purchase_date DESC';
        const [rows] = await connection.execute(query, params);
        console.log(`Purchase history query result: ${rows.length} rows`);
        res.json(rows);
    } catch (err) {
        console.error('Error in /api/purchase-history:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    } finally {
        if (connection) connection.release();
    }
});

// Sale History
app.get('/api/sale-history', async (req, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const { start, end } = req.query;
        let query = `
            SELECT sh.*, c.crop_name 
            FROM sale_history sh 
            JOIN crops c ON sh.crop_id = c.crop_id
        `;
        const params = [];
        if (start && end) {
            query += ' WHERE sale_date BETWEEN ? AND ?';
            params.push(new Date(start).toISOString().split('T')[0], new Date(end).toISOString().split('T')[0]);
            console.log(`Filtering sale history with start=${params[0]} and end=${params[1]}`);
        }
        query += ' ORDER BY sale_date DESC';
        const [rows] = await connection.execute(query, params);
        console.log(`Sale history query result: ${rows.length} rows`);
        res.json(rows);
    } catch (err) {
        console.error('Error in /api/sale-history:', err);
        res.status(500).json({ success: false, message: 'Server error', error: err.message });
    } finally {
        if (connection) connection.release();
    }
});

// Crop Storage
app.get('/api/crop-storage', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.execute(
            'SELECT cs.crop_id, c.crop_name, SUM(cs.quantity) as quantity FROM crop_storage cs JOIN crops c ON cs.crop_id = c.crop_id GROUP BY cs.crop_id, c.crop_name HAVING SUM(cs.quantity) > 0'
        );
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/crop-storage:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// User Management
app.get('/api/users', async (req, res) => {
    try {
        const connection = await pool.getConnection();
        const [rows] = await connection.execute('SELECT user_id, name, email, phone, address FROM users WHERE role = "farmer"');
        res.json(rows);
        connection.release();
    } catch (err) {
        console.error('Error in /api/users:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

app.post('/api/update-user/:userId', async (req, res) => {
    const { userId } = req.params;
    const { name, email, phone, address, password } = req.body;
    try {
        const connection = await pool.getConnection();
        if (password) {
            await connection.execute(
                'UPDATE users SET name = ?, email = ?, phone = ?, address = ?, password = ? WHERE user_id = ?',
                [name, email, phone, address, password, userId]
            );
        } else {
            await connection.execute(
                'UPDATE users SET name = ?, email = ?, phone = ?, address = ? WHERE user_id = ?',
                [name, email, phone, address, userId]
            );
        }
        res.json({ success: true, message: 'User updated' });
        connection.release();
    } catch (err) {
        console.error('Error in /api/update-user:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Farmer Earnings Report
app.get('/api/farmer-earnings/:userId', async (req, res) => {
    let connection;
    try {
        const { userId } = req.params;
        connection = await pool.getConnection();
        const [submissions] = await connection.execute(
            `SELECT cs.*, c.crop_name 
             FROM crop_submissions cs 
             JOIN crops c ON cs.crop_id = c.crop_id 
             WHERE cs.user_id = ? AND cs.status = 'accepted'`,
            [userId]
        );
        
        const earningsData = submissions.map(sub => ({
            crop_name: sub.crop_name,
            quantity: parseFloat(sub.quantity),
            buying_price: parseFloat(sub.buying_price),
            total_earned: parseFloat(sub.quantity) * parseFloat(sub.buying_price),
            submission_date: sub.submission_date
        }));
        
        const totalEarnings = earningsData.reduce((sum, e) => sum + e.total_earned, 0);
        const totalQuantity = earningsData.reduce((sum, e) => sum + e.quantity, 0);
        
        res.json({
            earnings: earningsData,
            totalEarnings,
            totalQuantity,
            totalSubmissions: submissions.length
        });
        connection.release();
    } catch (err) {
        console.error('Error in /api/farmer-earnings:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    } finally {
        if (connection) connection.release();
    }
});

// Start server after confirming database connection
async function startServer() {
    try {
        const connection = await pool.getConnection();
        console.log('Connected to MySQL database');
        connection.release();
        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });
    } catch (err) {
        console.error('Failed to connect to MySQL database:', err);
        process.exit(1);
    }
}

startServer();