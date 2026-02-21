function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert ${type}`;
    alertDiv.textContent = message;
    const container = document.querySelector('.container') || document.querySelector('main') || document.body;
    container.prepend(alertDiv);
    setTimeout(() => alertDiv.remove(), 3000);
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const toggle = document.querySelector(`#${inputId} + .toggle-password`);
    if (input.type === 'password') {
        input.type = 'text';
        toggle.textContent = 'Hide';
    } else {
        input.type = 'password';
        toggle.textContent = 'Show';
    }
}

// Validation functions
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validatePhone(phone) {
    const phoneRegex = /^[\d+\-\s()]{10,}$/;
    return phoneRegex.test(phone);
}

function showLoading(show = true) {
    let spinner = document.getElementById('loadingSpinner');
    if (show) {
        if (!spinner) {
            spinner = document.createElement('div');
            spinner.id = 'loadingSpinner';
            spinner.className = 'loading-spinner';
            spinner.innerHTML = '<div class="spinner"></div><p>Loading...</p>';
            document.body.appendChild(spinner);
        }
        spinner.style.display = 'flex';
    } else {
        if (spinner) spinner.style.display = 'none';
    }
}

function showConfirm(message) {
    return new Promise(resolve => {
        const modal = document.createElement('div');
        modal.className = 'confirm-modal';
        modal.innerHTML = `
            <div class="confirm-content">
                <p>${message}</p>
                <div class="confirm-buttons">
                    <button class="confirm-yes">Confirm</button>
                    <button class="confirm-no">Cancel</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        modal.querySelector('.confirm-yes').onclick = () => {
            document.body.removeChild(modal);
            resolve(true);
        };
        modal.querySelector('.confirm-no').onclick = () => {
            document.body.removeChild(modal);
            resolve(false);
        };
    });
}

// CSV Export function
function exportToCSV(data, filename) {
    const headers = Object.keys(data[0]);
    const csv = [
        headers.join(','),
        ...data.map(row => headers.map(header => {
            const value = row[header];
            return typeof value === 'string' ? `"${value}"` : value;
        }).join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
}

async function populateCrops(selectId) {
    try {
        const response = await fetch('/api/crops');
        const crops = await response.json();
        const select = document.getElementById(selectId);
        select.innerHTML = '<option value="">Select Crop</option>';
        crops.forEach(crop => {
            const option = document.createElement('option');
            option.value = crop.crop_id;
            option.textContent = crop.crop_name;
            select.appendChild(option);
        });
    } catch (err) {
        showAlert('Failed to load crops', 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Login Page
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const emailOrPhone = document.getElementById('emailOrPhone').value;
            const password = document.getElementById('password').value;
            try {
                const response = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ emailOrPhone, password })
                });
                const data = await response.json();
                if (data.success) {
                    localStorage.setItem('userId', data.user.id);
                    localStorage.setItem('role', data.user.role);
                    window.location.href = data.user.role === 'admin' ? 'admin_dashboard.html' : 'farmer_dashboard.html';
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert('Server error');
            }
        });
    }

    // Register Page
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value.trim();
            const email = document.getElementById('email').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const address = document.getElementById('address').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            
            if (!validateEmail(email)) {
                alert('Please enter a valid email address');
                return;
            }
            if (!validatePhone(phone)) {
                alert('Please enter a valid phone number (at least 10 digits)');
                return;
            }
            if (password !== confirmPassword) {
                alert('Passwords do not match');
                return;
            }
            if (password.length < 6) {
                alert('Password must be at least 6 characters');
                return;
            }
            
            try {
                const response = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, phone, address, password })
                });
                const data = await response.json();
                if (data.success) {
                    alert('Registration successful');
                    setTimeout(() => window.location.href = 'login.html', 1000);
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert('Server error');
            }
        });
    }

    // Contact Admin Page
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const message = document.getElementById('message').value.trim();
            
            if (!validateEmail(email)) {
                alert('Please enter a valid email address');
                return;
            }
            if (!validatePhone(phone)) {
                alert('Please enter a valid phone number (at least 10 digits)');
                return;
            }
            if (message.length < 10) {
                alert('Message must be at least 10 characters');
                return;
            }
            
            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, phone, message })
                });
                const data = await response.json();
                if (data.success) {
                    alert('Message sent to admin');
                    contactForm.reset();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert('Server error');
            }
        });
    }

    // Farmer Dashboard
    if (document.getElementById('farmerDashboard')) {
        const userId = localStorage.getItem('userId');
        Promise.all([
            fetch(`/api/farmer-dashboard/${userId}`).then(res => res.json()),
            fetch(`/api/farmer-earnings/${userId}`).then(res => res.json())
        ])
        .then(([dashData, earningsData]) => {
            document.getElementById('totalCrops').textContent = dashData.total;
            document.getElementById('approvedCrops').textContent = dashData.approved;
            document.getElementById('pendingCrops').textContent = dashData.pending;
            document.getElementById('totalEarnings').textContent = earningsData.totalEarnings.toFixed(2);
            document.getElementById('totalQuantitySold').textContent = earningsData.totalQuantity.toFixed(2);
        })
        .catch(err => {
            console.error('Error loading dashboard:', err);
            alert('Failed to load dashboard data');
        });
    }

    // Add Crop Page
    const addCropForm = document.getElementById('addCropForm');
    if (addCropForm) {
        populateCrops('crop');
        document.getElementById('crop').addEventListener('change', async (e) => {
            const cropId = e.target.value;
            if (cropId) {
                const response = await fetch('/api/crops');
                const crops = await response.json();
                const crop = crops.find(c => c.crop_id == cropId);
                document.getElementById('buyingPrice').value = crop.buying_price;
                
                const dashResponse = await fetch('/api/admin-dashboard');
                const dashData = await dashResponse.json();
                const availableStorage = dashData.storage.total_storage - dashData.storage.used_storage;
                document.getElementById('quantityHelp').textContent = `Available storage: ${availableStorage.toFixed(2)} kg`;
            } else {
                document.getElementById('buyingPrice').value = '';
                document.getElementById('quantityHelp').textContent = '';
            }
        });
        addCropForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const userId = localStorage.getItem('userId');
            const cropId = document.getElementById('crop').value;
            const quantity = parseFloat(document.getElementById('quantity').value);
            const selectedCropName = document.querySelector('#crop option:checked').textContent;
            
            if (quantity <= 0) {
                alert('Quantity must be greater than 0');
                return;
            }
            
            try {
                showLoading(true);
                const response = await fetch('/api/admin-dashboard');
                const data = await response.json();
                const availableStorage = data.storage.total_storage - data.storage.used_storage;
                
                if (quantity > availableStorage) {
                    alert(`Quantity exceeds available storage (${availableStorage.toFixed(2)} kg)`);
                    showLoading(false);
                    return;
                }
                const submitResponse = await fetch('/api/add-crop', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId, cropId, quantity })
                });
                const submitData = await submitResponse.json();
                if (submitData.success) {
                    alert('Crop submitted successfully');
                    addCropForm.reset();
                    document.getElementById('quantityHelp').textContent = '';
                } else {
                    alert(submitData.message);
                }
            } catch (err) {
                alert('Server error');
            } finally {
                showLoading(false);
            }
        });
    }

    // Submission History
 if (document.getElementById('submissionHistoryTable')) {
        const userId = localStorage.getItem('userId');
        async function loadSubmissionHistory() {
            try {
                // Fetch submission history
                const response = await fetch(`/api/submission-history/${userId}`);
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();
                const tbody = document.getElementById('submissionHistoryTable');
                tbody.innerHTML = '';
                data.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.crop_name}</td>
                        <td>${row.quantity}</td>
                        <td>${row.buying_price}</td>
                        <td>${row.total_price}</td>
                        <td>${row.status}</td>
                        <td>${new Date(row.submission_date).toLocaleDateString()}</td>
                    `;
                    tbody.appendChild(tr);
                });
                // Update metrics
                const totalCrops = data.length;
                const approvedCrops = data.filter(row => row.status === 'accepted').length;
                const rejectedCrops = data.filter(row => row.status === 'rejected').length;
                const soldCrops = data
                    .filter(row => row.status === 'accepted')
                    .reduce((sum, row) => sum + parseFloat(row.quantity), 0);
                const totalPriceSold = data
                    .filter(row => row.status === 'accepted')
                    .reduce((sum, row) => sum + parseFloat(row.total_price), 0);
                document.getElementById('totalCrops').textContent = totalCrops;
                document.getElementById('approvedCrops').textContent = approvedCrops;
                document.getElementById('rejectedCrops').textContent = rejectedCrops;
                document.getElementById('soldCrops').textContent = soldCrops.toFixed(2);
                document.getElementById('totalPriceSold').textContent = totalPriceSold.toFixed(2);
            } catch (err) {
                console.error('Error loading submission history:', err);
                showAlert('Failed to load submission history', 'error');
            }
        }
        loadSubmissionHistory();
    }

    // Admin Dashboard
    if (document.getElementById('adminDashboard')) {
        fetch('/api/admin-dashboard')
            .then(res => res.json())
            .then(data => {
                document.getElementById('totalCrops').textContent = data.totalCrops;
                document.getElementById('totalFarmers').textContent = data.totalFarmers;
                document.getElementById('totalExpenses').textContent = data.totalExpenses;
                document.getElementById('moneyInventory').textContent = data.moneyInventory;
                document.getElementById('totalStorage').textContent = data.storage.total_storage;
                document.getElementById('usedStorage').textContent = data.storage.used_storage;
                document.getElementById('freeStorage').textContent = data.storage.total_storage - data.storage.used_storage;
            })
            .catch(() => showAlert('Failed to load dashboard', 'error'));
    }

    // Crop Approval
  if (document.getElementById('approvalTable')) {
        async function loadCropApprovalData() {
            try {
                // Load Free Storage and Money Inventory
                const dashboardResponse = await fetch('/api/admin-dashboard');
                if (!dashboardResponse.ok) throw new Error(`HTTP error! status: ${dashboardResponse.status}`);
                const dashboardData = await dashboardResponse.json();
                console.log('Dashboard data:', dashboardData); // Debug log
                document.getElementById('freeStorage').textContent = (
                    dashboardData.storage.total_storage - dashboardData.storage.used_storage
                ).toFixed(2);
                document.getElementById('totalMoneyLeft').textContent = (
                    typeof dashboardData.moneyInventory === 'number' ? dashboardData.moneyInventory : 0
                ).toFixed(2);

                // Load Pending Crop Approvals
                const pendingResponse = await fetch('/api/crop-approvals');
                if (!pendingResponse.ok) throw new Error(`HTTP error! status: ${pendingResponse.status}`);
                const pendingData = await pendingResponse.json();
                console.log('Pending submissions data:', pendingData); // Debug log
                const tbodyApproval = document.getElementById('approvalTable');
                tbodyApproval.innerHTML = '';
                if (pendingData.length === 0) {
                    showAlert('No pending crop approvals found', 'info');
                    tbodyApproval.innerHTML = '<tr><td colspan="7">No pending submissions available</td></tr>';
                }
                pendingData.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.crop_name}</td>
                        <td>${row.quantity}</td>
                        <td>${row.buying_price}</td>
                        <td>${row.total_price}</td>
                        <td>${row.name}</td>
                        <td>${row.phone}</td>
                        <td>
                            <button onclick="approveCrop(${row.submission_id}, 'accept')">Accept</button>
                            <button onclick="approveCrop(${row.submission_id}, 'reject')">Reject</button>
                        </td>
                    `;
                    tbodyApproval.appendChild(tr);
                });

                // Load Purchase History
                const purchaseResponse = await fetch('/api/purchase-history');
                if (!purchaseResponse.ok) throw new Error(`HTTP error! status: ${purchaseResponse.status}`);
                const purchaseData = await purchaseResponse.json();
                console.log('Purchase history data:', purchaseData); // Debug log
                const tbodyPurchase = document.getElementById('purchaseHistoryTable');
                tbodyPurchase.innerHTML = '';
                if (purchaseData.length === 0) {
                    showAlert('No purchase history found', 'info');
                    tbodyPurchase.innerHTML = '<tr><td colspan="6">No purchase history available</td></tr>';
                }
                purchaseData.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.crop_name}</td>
                        <td>${row.quantity}</td>
                        <td>${row.unit_price}</td>
                        <td>${row.total_price}</td>
                        <td>${row.farmer_phone}</td>
                        <td>${new Date(row.purchase_date).toLocaleDateString()}</td>
                    `;
                    tbodyPurchase.appendChild(tr);
                });

                // Update Metrics
                const totalApproved = purchaseData.length; // Count approved submissions from purchase history
                const totalPurchased = purchaseData.reduce((sum, row) => sum + parseFloat(row.quantity), 0);
                const saleResponse = await fetch('/api/sale-history');
                if (!saleResponse.ok) throw new Error(`HTTP error! status: ${saleResponse.status}`);
                const saleData = await saleResponse.json();
                console.log('Sale history data:', saleData); // Debug log
                const totalSoldPrice = saleData.reduce((sum, row) => sum + parseFloat(row.total_price), 0);
                document.getElementById('totalApproved').textContent = totalApproved;
                document.getElementById('totalPurchased').textContent = totalPurchased.toFixed(2);
                document.getElementById('totalSoldPrice').textContent = totalSoldPrice.toFixed(2);
            } catch (err) {
                console.error('Error loading crop approval data:', err);
                showAlert('Failed to load approvals or purchase history', 'error');
            }
        }
        loadCropApprovalData();
    }
    // Sell Crop
    const sellCropForm = document.getElementById('sellCropForm');
    if (sellCropForm) {
        populateCrops('crop');
        let cropStorageData = [];
        document.getElementById('crop').addEventListener('change', async (e) => {
            const cropId = e.target.value;
            if (cropId) {
                const response = await fetch('/api/crops');
                const crops = await response.json();
                const crop = crops.find(c => c.crop_id == cropId);
                document.getElementById('sellingPrice').value = crop.selling_price;
            } else {
                document.getElementById('sellingPrice').value = '';
            }
        });
        sellCropForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const cropId = document.getElementById('crop').value;
            const quantity = document.getElementById('quantity').value;
            const buyerName = document.getElementById('buyerName').value;
            const buyerPhone = document.getElementById('buyerPhone').value;
            const cropStorage = cropStorageData.find(cs => cs.crop_id == cropId);
            
            if (cropStorage && parseFloat(cropStorage.quantity) < parseFloat(quantity)) {
                alert(`Insufficient stock. Available: ${cropStorage.quantity} kg`);
                return;
            }
            
            const confirmed = await showConfirm(`Are you sure you want to sell ${quantity} kg to ${buyerName}?`);
            if (!confirmed) return;
            
            console.log('Submitting sell crop:', { cropId, quantity, buyerName, buyerPhone });
            try {
                showLoading(true);
                const response = await fetch('/api/sell-crop', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ cropId, quantity, buyerName, buyerPhone })
                });
                const data = await response.json();
                console.log('Sell crop response:', data);
                if (data.success) {
                    alert('Crop sold successfully');
                    sellCropForm.reset();
                    document.getElementById('sellingPrice').value = '';
                    filterSaleHistory();
                    loadCropStorage();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                console.error('Error submitting sell crop:', err);
                alert('Server error');
            } finally {
                showLoading(false);
            }
        });
        async function loadSaleHistory() {
            try {
                const response = await fetch('/api/sale-history');
                const data = await response.json();
                const tbody = document.getElementById('saleHistoryTable');
                tbody.innerHTML = '';
                data.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.crop_name}</td>
                        <td>${row.quantity}</td>
                        <td>${row.unit_price}</td>
                        <td>${row.total_price}</td>
                        <td>${row.buyer_name} (${row.buyer_phone})</td>
                        <td>${new Date(row.sale_date).toLocaleDateString()}</td>
                    `;
                    tbody.appendChild(tr);
                });
            } catch (err) {
                showAlert('Failed to load sale history', 'error');
            }
        }
        async function loadCropStorage() {
            try {
                const response = await fetch('/api/crop-storage');
                cropStorageData = await response.json();
                const tbody = document.getElementById('cropStorageTable');
                tbody.innerHTML = '';
                cropStorageData.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.crop_name}</td>
                        <td>${row.quantity}</td>
                    `;
                    tbody.appendChild(tr);
                });
            } catch (err) {
                showAlert('Failed to load crop storage', 'error');
            }
        }
        loadSaleHistory();
        loadCropStorage();
    }

    // Crop Management
    const addCropTypeForm = document.getElementById('addCropTypeForm');
    if (addCropTypeForm) {
        addCropTypeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const cropName = document.getElementById('cropName').value.trim();
            const buyingPrice = document.getElementById('buyingPrice').value;
            const sellingPrice = document.getElementById('sellingPrice').value;
            const conversionRatio = document.getElementById('conversionRatio').value;
            
            if (!cropName || !buyingPrice || !sellingPrice || !conversionRatio) {
                alert('All fields are required');
                return;
            }
            
            if (parseFloat(buyingPrice) <= 0 || parseFloat(sellingPrice) <= 0 || parseFloat(conversionRatio) <= 0) {
                alert('All prices and conversion ratio must be greater than 0');
                return;
            }
            
            // Check for duplicate crop names
            try {
                const cropsResponse = await fetch('/api/crops');
                const crops = await cropsResponse.json();
                if (crops.some(c => c.crop_name.toLowerCase() === cropName.toLowerCase())) {
                    alert(`Crop "${cropName}" already exists!`);
                    return;
                }
            } catch (err) {
                console.error('Error checking crops:', err);
            }
            
            try {
                showLoading(true);
                const response = await fetch('/api/add-crop-type', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ cropName, buyingPrice, sellingPrice, conversionRatio })
                });
                const data = await response.json();
                if (data.success) {
                    alert('Crop type added');
                    addCropTypeForm.reset();
                    loadCropTable();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert('Server error');
            } finally {
                showLoading(false);
            }
        });
        async function loadCropTable() {
            try {
                const response = await fetch('/api/crops');
                const crops = await response.json();
                const tbody = document.getElementById('cropTable');
                tbody.innerHTML = '';
                crops.forEach(crop => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><input type="text" value="${crop.crop_name}" id="cropName${crop.crop_id}"></td>
                        <td><input type="number" value="${crop.buying_price}" id="buyingPrice${crop.crop_id}"></td>
                        <td><input type="number" value="${crop.selling_price}" id="sellingPrice${crop.crop_id}"></td>
                        <td><input type="number" value="${crop.conversion_ratio}" id="conversionRatio${crop.crop_id}"></td>
                        <td><button onclick="updateCrop(${crop.crop_id})">Update</button></td>
                    `;
                    tbody.appendChild(tr);
                });
            } catch (err) {
                showAlert('Failed to load crops', 'error');
            }
        }
        loadCropTable();
    }

    // Storage Management
    const storageForm = document.getElementById('storageForm');
    if (storageForm) {
        console.log('Loading storage data...');
        fetch('/api/admin-dashboard')
            .then(res => res.json())
            .then(data => {
                console.log('Storage data received:', data.storage);
                document.getElementById('totalStorage').textContent = data.storage.total_storage;
                document.getElementById('usedStorage').textContent = data.storage.used_storage;
                document.getElementById('freeStorage').textContent = data.storage.total_storage - data.storage.used_storage;
            })
            .catch(err => {
                console.error('Failed to load storage data:', err);
                showAlert('Failed to load storage data', 'error');
            });
        storageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const action = document.getElementById('storageAction').value;
            const amount = document.getElementById('storageAmount').value;
            console.log(`Submitting storage update: Action=${action}, Amount=${amount}`);
            try {
                const response = await fetch('/api/update-storage', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action, amount })
                });
                const data = await response.json();
                console.log('Storage update response:', data);
                if (data.success) {
                    showAlert(`Storage ${action === 'increase' ? 'increased' : 'decreased'}`, 'success');
                    storageForm.reset();
                    fetch('/api/admin-dashboard')
                        .then(res => res.json())
                        .then(data => {
                            console.log('Updated storage data:', data.storage);
                            document.getElementById('totalStorage').textContent = data.storage.total_storage;
                            document.getElementById('usedStorage').textContent = data.storage.used_storage;
                            document.getElementById('freeStorage').textContent = data.storage.total_storage - data.storage.used_storage;
                        })
                        .catch(err => {
                            console.error('Failed to reload storage data:', err);
                            showAlert('Failed to reload storage data', 'error');
                        });
                } else {
                    showAlert(data.message, 'error');
                }
            } catch (err) {
                console.error('Error updating storage:', err);
                showAlert('Server error', 'error');
            }
        });
    }

    // Money Inventory
    const moneyForm = document.getElementById('moneyForm');
    if (moneyForm) {
        // Load current money
        fetch('/api/admin-dashboard')
            .then(res => res.json())
            .then(data => {
                document.getElementById('currentMoney').textContent = data.moneyInventory;
            })
            .catch(() => showAlert('Failed to load current money', 'error'));

        // Load transactions
        fetch('/api/money-transactions')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('moneyTransactionTable');
                tbody.innerHTML = '';
                data.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.amount}</td>
                        <td>${row.description}</td>
                        <td>${new Date(row.transaction_date).toLocaleDateString()}</td>
                        <td>${row.action}</td>
                    `;
                    tbody.appendChild(tr);
                });
            })
            .catch(() => showAlert('Failed to load money transactions', 'error'));

        moneyForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const amount = document.getElementById('moneyAmount').value;
            const description = document.getElementById('moneyDescription').value;
            const action = document.getElementById('moneyAction').value;
            const date = document.getElementById('moneyDate').value;
            try {
                const response = await fetch('/api/update-money', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ amount, description, action, date })
                });
                const data = await response.json();
                if (data.success) {
                    showAlert('Money inventory updated', 'success');
                    moneyForm.reset();
                    // Reload current money
                    fetch('/api/admin-dashboard')
                        .then(res => res.json())
                        .then(data => {
                            document.getElementById('currentMoney').textContent = data.moneyInventory;
                        });
                    // Reload transactions
                    fetch('/api/money-transactions')
                        .then(res => res.json())
                        .then(data => {
                            const tbody = document.getElementById('moneyTransactionTable');
                            tbody.innerHTML = '';
                            data.forEach(row => {
                                const tr = document.createElement('tr');
                                tr.innerHTML = `
                                    <td>${row.amount}</td>
                                    <td>${row.description}</td>
                                    <td>${new Date(row.transaction_date).toLocaleDateString()}</td>
                                    <td>${row.action}</td>
                                `;
                                tbody.appendChild(tr);
                            });
                        });
                } else {
                    showAlert(data.message, 'error');
                }
            } catch (err) {
                showAlert('Server error', 'error');
            }
        });
    }

    // Expense Management
    const expenseForm = document.getElementById('expenseForm');
    if (expenseForm) {
        fetch('/api/expense-history')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('expenseTable');
                tbody.innerHTML = '';
                data.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.title}</td>
                        <td>${row.amount}</td>
                        <td>${new Date(row.expense_date).toLocaleDateString()}</td>
                    `;
                    tbody.appendChild(tr);
                });
            });
        expenseForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('expenseTitle').value;
            const amount = document.getElementById('expenseAmount').value;
            const date = document.getElementById('expenseDate').value;
            try {
                const response = await fetch('/api/add-expense', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ title, amount, date })
                });
                const data = await response.json();
                if (data.success) {
                    showAlert('Expense added', 'success');
                    expenseForm.reset();
                    fetch('/api/expense-history')
                        .then(res => res.json())
                        .then(data => {
                            const tbody = document.getElementById('expenseTable');
                            tbody.innerHTML = '';
                            data.forEach(row => {
                                const tr = document.createElement('tr');
                                tr.innerHTML = `
                                    <td>${row.title}</td>
                                    <td>${row.amount}</td>
                                    <td>${new Date(row.expense_date).toLocaleDateString()}</td>
                                `;
                                tbody.appendChild(tr);
                            });
                        });
                } else {
                    showAlert(data.message, 'error');
                }
            } catch (err) {
                showAlert('Server error', 'error');
            }
        });
    }

    // User Management
    if (document.getElementById('userTable')) {
        fetch('/api/users')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('userTable');
                tbody.innerHTML = '';
                data.forEach(user => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><input type="text" value="${user.name}" id="name${user.user_id}"></td>
                        <td><input type="text" value="${user.email}" id="email${user.user_id}"></td>
                        <td><input type="text" value="${user.phone}" id="phone${user.user_id}"></td>
                        <td><input type="text" value="${user.address}" id="address${user.user_id}"></td>
                        <td><input type="password" id="password${user.user_id}"></td>
                        <td><input type="password" id="confirmPassword${user.user_id}"></td>
                        <td><button onclick="updateUser(${user.user_id})">Update</button></td>
                    `;
                    tbody.appendChild(tr);
                });
            })
            .catch(() => showAlert('Failed to load users', 'error'));
    }

    // Contact Response Page
    if (document.getElementById('pendingContactsTable')) {
        // Load pending contacts
        fetch('/api/pending-contacts')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('pendingContactsTable');
                tbody.innerHTML = '';
                data.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.phone}</td>
                        <td>${row.email}</td>
                        <td>${row.message}</td>
                        <td><button onclick="solveContact(${row.id})">Solve</button></td>
                    `;
                    tbody.appendChild(tr);
                });
            })
            .catch(() => showAlert('Failed to load pending contacts', 'error'));

        // Load solved contacts
        fetch('/api/solved-contacts')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('solvedContactsTable');
                tbody.innerHTML = '';
                data.forEach(row => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>${row.phone}</td>
                        <td>${row.email}</td>
                        <td>${row.message}</td>
                        <td>${new Date(row.solved_date).toLocaleDateString()}</td>
                    `;
                    tbody.appendChild(tr);
                });
            })
            .catch(() => showAlert('Failed to load solved contacts', 'error'));
    }
});

async function approveCrop(submissionId, action) {
    const message = action === 'accept' 
        ? 'Are you sure you want to ACCEPT this crop submission?' 
        : 'Are you sure you want to REJECT this crop submission?';
    
    const confirmed = await showConfirm(message);
    if (!confirmed) return;
    
    console.log(`Approving crop: submissionId=${submissionId}, action=${action}`);
    try {
        showLoading(true);
        const response = await fetch(`/api/crop-approval/${submissionId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action })
        });
        const data = await response.json();
        if (data.success) {
            alert(`Crop ${action === 'accept' ? 'accepted' : 'rejected'} successfully`);
            window.location.reload();
        } else {
            alert(data.message);
        }
    } catch (err) {
        alert('Server error');
    } finally {
        showLoading(false);
    }
}

async function updateCrop(cropId) {
    const cropName = document.getElementById(`cropName${cropId}`).value;
    const buyingPrice = document.getElementById(`buyingPrice${cropId}`).value;
    const sellingPrice = document.getElementById(`sellingPrice${cropId}`).value;
    const conversionRatio = document.getElementById(`conversionRatio${cropId}`).value;
    try {
        const response = await fetch(`/api/update-crop/${cropId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cropName, buyingPrice, sellingPrice, conversionRatio })
        });
        const data = await response.json();
        if (data.success) {
            showAlert('Crop updated', 'success');
        } else {
            showAlert(data.message, 'error');
        }
    } catch (err) {
        showAlert('Server error', 'error');
    }
}

async function solveContact(contactId) {
    try {
        const response = await fetch(`/api/solve-contact/${contactId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const data = await response.json();
        if (data.success) {
            showAlert('Contact marked as solved', 'success');
            window.location.reload();
        } else {
            showAlert(data.message, 'error');
        }
    } catch (err) {
        showAlert('Server error', 'error');
    }
}

async function updateUser(userId) {
    const name = document.getElementById(`name${userId}`).value;
    const email = document.getElementById(`email${userId}`).value;
    const phone = document.getElementById(`phone${userId}`).value;
    const address = document.getElementById(`address${userId}`).value;
    const password = document.getElementById(`password${userId}`).value;
    const confirmPassword = document.getElementById(`confirmPassword${userId}`).value;
    if (password && password !== confirmPassword) {
        showAlert('Passwords do not match', 'error');
        return;
    }
    try {
        const response = await fetch(`/api/update-user/${userId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, address, password })
        });
        const data = await response.json();
        if (data.success) {
            showAlert('User updated', 'success');
        } else {
            showAlert(data.message, 'error');
        }
    } catch (err) {
        showAlert('Server error', 'error');
    }
}

async function filterPurchaseHistory() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    if (!startDate || !endDate) {
        showAlert('Please select both start and end dates', 'error');
        return;
    }
    try {
        // Load Free Storage and Money Inventory (unchanged by filter)
        const dashboardResponse = await fetch('/api/admin-dashboard');
        if (!dashboardResponse.ok) throw new Error(`HTTP error! status: ${dashboardResponse.status}`);
        const dashboardData = await dashboardResponse.json();
        console.log('Filtered dashboard data:', dashboardData); // Debug log
        document.getElementById('freeStorage').textContent = (
            dashboardData.storage.total_storage - dashboardData.storage.used_storage
        ).toFixed(2);
        document.getElementById('totalMoneyLeft').textContent = (
            typeof dashboardData.moneyInventory === 'number' ? dashboardData.moneyInventory : 0
        ).toFixed(2);

        // Load Filtered Pending Crop Approvals
        const pendingResponse = await fetch(`/api/crop-approvals?start=${startDate}&end=${endDate}`);
        if (!pendingResponse.ok) {
            const errorData = await pendingResponse.json().catch(() => ({ message: 'No detailed error available' }));
            throw new Error(`HTTP error! status: ${pendingResponse.status}, message: ${errorData.message}`);
        }
        const pendingData = await pendingResponse.json();
        console.log('Filtered pending submissions data:', pendingData); // Debug log
        const tbodyApproval = document.getElementById('approvalTable');
        tbodyApproval.innerHTML = '';
        if (pendingData.length === 0) {
            showAlert('No pending crop approvals found for the selected date range', 'info');
            tbodyApproval.innerHTML = '<tr><td colspan="7">No pending submissions available</td></tr>';
        }
        pendingData.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.crop_name}</td>
                <td>${row.quantity}</td>
                <td>${row.buying_price}</td>
                <td>${row.total_price}</td>
                <td>${row.name}</td>
                <td>${row.phone}</td>
                <td>
                    <button onclick="approveCrop(${row.submission_id}, 'accept')">Accept</button>
                    <button onclick="approveCrop(${row.submission_id}, 'reject')">Reject</button>
                </td>
            `;
            tbodyApproval.appendChild(tr);
        });

        // Load Filtered Purchase History
        const purchaseResponse = await fetch(`/api/purchase-history?start=${startDate}&end=${endDate}`);
        if (!purchaseResponse.ok) {
            const errorData = await purchaseResponse.json().catch(() => ({ message: 'No detailed error available' }));
            throw new Error(`HTTP error! status: ${purchaseResponse.status}, message: ${errorData.message}`);
        }
        const purchaseData = await purchaseResponse.json();
        console.log('Filtered purchase history data:', purchaseData); // Debug log
        const tbodyPurchase = document.getElementById('purchaseHistoryTable');
        tbodyPurchase.innerHTML = '';
        if (purchaseData.length === 0) {
            showAlert('No purchase history found for the selected date range', 'info');
            tbodyPurchase.innerHTML = '<tr><td colspan="6">No purchase history available</td></tr>';
        }
        purchaseData.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.crop_name}</td>
                <td>${row.quantity}</td>
                <td>${row.unit_price}</td>
                <td>${row.total_price}</td>
                <td>${row.farmer_phone}</td>
                <td>${new Date(row.purchase_date).toLocaleDateString()}</td>
            `;
            tbodyPurchase.appendChild(tr);
        });

        // Update Metrics (except totalMoneyLeft)
        const totalApproved = purchaseData.length; // Count approved submissions from purchase history
        const totalPurchased = purchaseData.reduce((sum, row) => sum + parseFloat(row.quantity), 0);
        const saleResponse = await fetch(`/api/sale-history?start=${startDate}&end=${endDate}`);
        if (!saleResponse.ok) throw new Error(`HTTP error! status: ${saleResponse.status}`);
        const saleData = await saleResponse.json();
        console.log('Filtered sale history data:', saleData); // Debug log
        const totalSoldPrice = saleData.reduce((sum, row) => sum + parseFloat(row.total_price), 0);
        document.getElementById('totalApproved').textContent = totalApproved;
        document.getElementById('totalPurchased').textContent = totalPurchased.toFixed(2);
        document.getElementById('totalSoldPrice').textContent = totalSoldPrice.toFixed(2);
    } catch (err) {
        console.error('Error in filterPurchaseHistory:', err);
        if (err.message.includes('Failed to fetch')) {
            showAlert('Server is not running or unreachable. Please start the server at http://localhost:3000', 'error');
        } else {
            showAlert(`Failed to load filtered purchase history: ${err.message}`, 'error');
        }
    }
}
async function filterSaleHistory() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    if (!startDate || !endDate) {
        showAlert('Please select both start and end dates', 'error');
        return;
    }
    try {
        const response = await fetch(`/api/sale-history?start=${startDate}&end=${endDate}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'No detailed error available' }));
            console.error('Fetch error:', errorData);
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.message}`);
        }
        const data = await response.json();
        const tbody = document.getElementById('saleHistoryTable');
        tbody.innerHTML = '';
        if (data.length === 0) {
            showAlert('No sale history found for the selected date range', 'info');
        }
        data.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.crop_name}</td>
                <td>${row.quantity}</td>
                <td>${row.unit_price}</td>
                <td>${row.total_price}</td>
                <td>${row.buyer_name} (${row.buyer_phone})</td>
                <td>${new Date(row.sale_date).toLocaleDateString()}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Error in filterSaleHistory:', err);
        if (err.message.includes('Failed to fetch')) {
            showAlert('Server is not running or unreachable. Please start the server at http://localhost:3000', 'error');
        } else {
            showAlert(`Failed to load filtered sale history: ${err.message}`, 'error');
        }
    }
}
async function filterSubmissionHistory() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    if (!startDate || !endDate) {
        alert('Please select both start and end dates');
        return;
    }
    try {
        const userId = localStorage.getItem('userId');
        const response = await fetch(`/api/submission-history/${userId}?start=${startDate}&end=${endDate}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'No detailed error available' }));
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.message}`);
        }
        const data = await response.json();
        window.submissionHistoryData = data; // Store for export
        const tbody = document.getElementById('submissionHistoryTable');
        tbody.innerHTML = '';
        if (data.length === 0) {
            alert('No submission history found for the selected date range');
        }
        data.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.crop_name}</td>
                <td>${row.quantity}</td>
                <td>${row.buying_price}</td>
                <td>${row.total_price}</td>
                <td>${row.status}</td>
                <td>${new Date(row.submission_date).toLocaleDateString()}</td>
            `;
            tbody.appendChild(tr);
        });
        // Update metrics
        const totalCrops = data.length;
        const approvedCrops = data.filter(row => row.status === 'accepted').length;
        const rejectedCrops = data.filter(row => row.status === 'rejected').length;
        const soldCrops = data
            .filter(row => row.status === 'accepted')
            .reduce((sum, row) => sum + parseFloat(row.quantity), 0);
        const totalPriceSold = data
            .filter(row => row.status === 'accepted')
            .reduce((sum, row) => sum + parseFloat(row.total_price), 0);
        document.getElementById('totalCrops').textContent = totalCrops;
        document.getElementById('approvedCrops').textContent = approvedCrops;
        document.getElementById('rejectedCrops').textContent = rejectedCrops;
        document.getElementById('soldCrops').textContent = soldCrops.toFixed(2);
        document.getElementById('totalPriceSold').textContent = totalPriceSold.toFixed(2);
    } catch (err) {
        console.error('Error in filterSubmissionHistory:', err);
        if (err.message.includes('Failed to fetch')) {
            alert('Server is not running or unreachable. Please start the server at http://localhost:3000');
        } else {
            alert(`Failed to load filtered submission history: ${err.message}`);
        }
    }
}

function exportSubmissionHistory() {
    if (!window.submissionHistoryData || window.submissionHistoryData.length === 0) {
        alert('No data to export. Please load data first using the filter.');
        return;
    }
    
    const exportData = window.submissionHistoryData.map(row => ({
        'Crop Name': row.crop_name,
        'Quantity (kg)': row.quantity,
        'Buying Price (৳)': row.buying_price,
        'Total Price (৳)': row.total_price,
        'Status': row.status,
        'Submission Date': new Date(row.submission_date).toLocaleDateString()
    }));
    
    exportToCSV(exportData, 'submission_history.csv');
    alert('Data exported successfully!');
}

async function filterMoneyTransactionHistory() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    if (!startDate || !endDate) {
        showAlert('Please select both start and end dates', 'error');
        return;
    }
    try {
        const response = await fetch(`/api/money-transactions?start=${startDate}&end=${endDate}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'No detailed error available' }));
            console.error('Fetch error:', errorData);
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.message}`);
        }
        const data = await response.json();
        const tbody = document.getElementById('moneyTransactionTable');
        tbody.innerHTML = '';
        if (data.length === 0) {
            showAlert('No money transactions found for the selected date range', 'info');
        }
        data.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.amount}</td>
                <td>${row.description}</td>
                <td>${new Date(row.transaction_date).toLocaleDateString()}</td>
                <td>${row.action}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Error in filterMoneyTransactionHistory:', err);
        if (err.message.includes('Failed to fetch')) {
            showAlert('Server is not running or unreachable. Please start the server at http://localhost:3000', 'error');
        } else {
            showAlert(`Failed to load filtered money transactions: ${err.message}`, 'error');
        }
    }
}

async function filterExpenseHistory() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    if (!startDate || !endDate) {
        showAlert('Please select both start and end dates', 'error');
        return;
    }
    try {
        const response = await fetch(`/api/expense-history?start=${startDate}&end=${endDate}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: 'No detailed error available' }));
            console.error('Fetch error:', errorData);
            throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.message}`);
        }
        const data = await response.json();
        const tbody = document.getElementById('expenseTable');
        tbody.innerHTML = '';
        if (data.length === 0) {
            showAlert('No expenses found for the selected date range', 'info');
        }
        data.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.title}</td>
                <td>${row.amount}</td>
                <td>${new Date(row.expense_date).toLocaleDateString()}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error('Error in filterExpenseHistory:', err);
        if (err.message.includes('Failed to fetch')) {
            showAlert('Server is not running or unreachable. Please start the server at http://localhost:3000', 'error');
        } else {
            showAlert(`Failed to load filtered expenses: ${err.message}`, 'error');
        }
    }
}