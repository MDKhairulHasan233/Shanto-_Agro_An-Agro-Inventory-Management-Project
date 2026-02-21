# Shanto Agro - Inventory Management System

A comprehensive web-based inventory management system designed for agricultural businesses. Shanto Agro allows farmers to submit crops, admins to manage inventory, track sales, handle expenses, and maintain financial records.

## 📋 Table of Contents
- [Features](#features)
- [System Requirements](#system-requirements)
- [Installation](#installation)
- [Database Setup](#database-setup)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [Project Structure](#project-structure)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [User Roles](#user-roles)
- [Technologies Used](#technologies-used)
- [Contributing](#contributing)
- [License](#license)

## ✨ Features

### For Farmers
- **User Registration & Login** - Secure account creation and authentication
- **Crop Submission** - Submit crops for sale with quantity and pricing information
- **Submission History** - View all crop submissions and their statuses
- **Contact Admin** - Send messages to administrators for support

### For Administrators
- **Admin Dashboard** - Overview of system statistics and activities
- **Crop Management** - Add, edit, and manage crop catalog
- **Crop Approval** - Review and approve/reject farmer crop submissions
- **Inventory Management** - Track storage capacity and crop inventory
- **Sales Management** - Record and manage crop sales transactions
- **Expense Management** - Track business expenses and costs
- **Financial Reports** - View financial transactions and summaries
- **User Management** - Manage farmer and admin accounts
- **Contact Management** - Respond to farmer inquiries

## 💻 System Requirements

- **Node.js** - v12.0 or higher
- **MySQL** - v5.7 or higher
- **Modern Web Browser** - Chrome, Firefox, Safari, or Edge

## 📦 Installation

### Step 1: Clone/Download the Project
```bash
# Navigate to the project directory
cd "Shanto agro 2 -Final"
```

### Step 2: Install Dependencies
```bash
npm install
```

This will install the required packages:
- Express.js - Web framework
- MySQL2 - Database driver
- CORS - Cross-Origin Resource Sharing
- Body-Parser - Request body parsing

## 🗄️ Database Setup

### Step 1: Create Database
Open MySQL command line or MySQL Workbench and execute:
```sql
mysql -u root -p
```

### Step 2: Import Database Schema
```bash
# From command line
mysql -u root -p shanto_agro < db.sql
```

**OR** manually run the SQL script:
1. Open your MySQL client
2. Create the database: `CREATE DATABASE shanto_agro;`
3. Use the database: `USE shanto_agro;`
4. Run the entire `db.sql` file

## ⚙️ Configuration

### Update MySQL Credentials
Edit `server.js` and update the database configuration:

```javascript
const dbConfig = {
    host: 'localhost',        // Your MySQL host
    user: 'root',             // Your MySQL username
    password: '',             // Your MySQL password (if any)
    database: 'shanto_agro',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};
```

### Default Admin Account
The system requires at least one admin account. Insert it into the database:
```sql
INSERT INTO users (role, name, email, phone, address, password) 
VALUES ('admin', 'Admin User', 'admin@shantoagro.com', '1234567890', 'Admin Address', 'admin123');
```

## 🚀 Running the Application

### Start the Server
```bash
npm start
```

Or directly:
```bash
node server.js
```

The application will run on: **http://localhost:3000**

### Access the Application
1. Open your web browser
2. Navigate to `http://localhost:3000`
3. Use your credentials to log in

## 📁 Project Structure

```
Shanto agro 2 -Final/
├── index.html                    # Home page
├── login.html                    # Login page
├── register.html                 # User registration
├── farmer_dashboard.html         # Farmer dashboard
├── admin_dashboard.html          # Admin dashboard
├── add_crop.html                 # Add new crops
├── crop_management.html          # Manage crops
├── crop_approval.html            # Approve/reject submissions
├── sell_crop.html                # Record crop sales
├── expense_management.html       # Manage expenses
├── user_management.html          # Manage users
├── submission_history.html       # View submissions
├── contact_admin.html            # Send messages to admin
├── contact_response.html         # Respond to messages
├── styles.css                    # Global styling
├── script.js                     # Frontend JavaScript
├── server.js                     # Express backend server
├── db.sql                        # Database schema
├── package.json                  # Project dependencies
└── update_contact_table.sql      # Database updates
```

## 👥 Usage

### For Farmers
1. **Register** - Create a new account via the Registration page
2. **Login** - Enter your email/phone and password
3. **Submit Crops** - Go to Farmer Dashboard and submit crops for sale
4. **Track Status** - View submission history and approval status
5. **Contact Admin** - Use the Contact Admin page for any support needs

### For Admins
1. **Login** - Use admin credentials to access the system
2. **Manage Crops** - Add new crop types and manage their prices
3. **Approve Submissions** - Review farmer submissions and accept/reject them
4. **Track Inventory** - Monitor storage capacity and stock levels
5. **Record Sales** - Add sales transactions to the system
6. **Manage Expenses** - Track business expenses
7. **View Reports** - Check financial transactions and summaries
8. **Respond to Contacts** - Answer farmer messages and support requests

## 🔌 API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/register` - User registration

### Crop Management
- `GET /api/crops` - Get all crops
- `POST /api/crops` - Add new crop
- `PUT /api/crops/:id` - Update crop
- `DELETE /api/crops/:id` - Delete crop

### Submissions
- `POST /api/submissions` - Submit crops
- `GET /api/submissions` - Get all submissions
- `PUT /api/submissions/:id/approve` - Approve submission
- `PUT /api/submissions/:id/reject` - Reject submission

### Inventory
- `GET /api/inventory` - Get inventory status
- `POST /api/sales` - Record a sale
- `GET /api/sales` - Get sales history

### Expenses
- `POST /api/expenses` - Add expense
- `GET /api/expenses` - Get expenses
- `DELETE /api/expenses/:id` - Delete expense

### Contact
- `POST /api/contacts` - Send contact message
- `GET /api/contacts` - Get all messages
- `PUT /api/contacts/:id` - Respond to message

## 👤 User Roles

### Farmer Role
- Submit crops for sale
- View submission status
- Contact administrators
- View personal dashboard

### Admin Role
- Full system access
- Manage crop catalog
- Approve/reject submissions
- Manage inventory and storage
- Record sales transactions
- Manage expenses
- View financial reports
- Manage user accounts
- Respond to farmer inquiries

## 🛠️ Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Additional Libraries**: 
  - cors - Cross-origin requests
  - body-parser - JSON parsing
  - mysql2/promise - Async database operations

## 📝 Database Tables

- **users** - User accounts (farmers and admins)
- **crops** - Crop catalog
- **crop_submissions** - Farmer crop submissions
- **crop_storage** - Current crop inventory
- **storage** - Storage capacity management
- **purchase_history** - Farmer crop purchases
- **sale_history** - Crop sales records
- **expenses** - Business expenses
- **money_transaction_log** - Financial transactions
- **contact_messages** - Farmer support messages

## 🔐 Security Notes

⚠️ **Important**: This is a development system. For production use:
- Implement proper password hashing (bcrypt, argon2)
- Add input validation and sanitization
- Implement user session management
- Use HTTPS/SSL
- Add rate limiting
- Implement proper error handling
- Use environment variables for sensitive data

## 🐛 Troubleshooting

### Database Connection Error
- Ensure MySQL is running
- Verify database credentials in `server.js`
- Check database `shanto_agro` exists

### Port Already in Use
- Change port in `server.js` if port 3000 is busy
- Or stop other services using port 3000

### CSS/JS Not Loading
- Clear browser cache
- Ensure static files path is correct in `server.js`

## 📧 Support

For issues or questions regarding this project, please contact the development team or use the in-app Contact Admin feature.

## 📄 License

This project is proprietary software. All rights reserved.

---

**Version**: 1.0.0  
**Last Updated**: February 2026
