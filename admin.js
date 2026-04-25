document.addEventListener('DOMContentLoaded', function() {
    const API = '/api/admin';
    let adminToken = localStorage.getItem('adminToken');

    // Check if already logged in
    if (adminToken) verifyAndLoad();

    // LOGIN
    document.getElementById('admin-login-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        const alert = document.getElementById('login-alert');
        const btn = document.getElementById('login-btn');
        const email = document.getElementById('admin-email').value;
        const password = document.getElementById('admin-password').value;

        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing In...';
        btn.disabled = true;
        alert.className = 'admin-alert';
        alert.textContent = '';

        try {
            const res = await fetch(`${API}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (res.ok) {
                adminToken = data.token;
                localStorage.setItem('adminToken', adminToken);
                showDashboard(data.admin.email);
                loadDashboard();
            } else {
                alert.className = 'admin-alert error';
                alert.textContent = data.message || 'Invalid credentials';
            }
        } catch {
            alert.className = 'admin-alert error';
            alert.textContent = 'Connection failed';
        }
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
        btn.disabled = false;
    });

    async function verifyAndLoad() {
        try {
            const res = await fetch(`${API}/verify`, { headers: authHeaders() });
            if (res.ok) {
                const data = await res.json();
                showDashboard(data.admin.email);
                loadDashboard();
            } else {
                localStorage.removeItem('adminToken');
                adminToken = null;
            }
        } catch { localStorage.removeItem('adminToken'); adminToken = null; }
    }

    function showDashboard(email) {
        document.getElementById('admin-login').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'flex';
        document.getElementById('admin-email-display').textContent = email;
    }

    function authHeaders() {
        return { 'Authorization': 'Bearer ' + adminToken, 'Content-Type': 'application/json' };
    }

    // LOGOUT
    document.getElementById('admin-logout').addEventListener('click', function() {
        localStorage.removeItem('adminToken');
        adminToken = null;
        document.getElementById('admin-dashboard').style.display = 'none';
        document.getElementById('admin-login').style.display = 'flex';
        document.getElementById('admin-password').value = '';
    });

    // SIDEBAR NAVIGATION
    document.querySelectorAll('.sidebar-menu a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            document.querySelectorAll('.sidebar-menu a').forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            const section = this.dataset.section;
            document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
            document.getElementById('sec-' + section).classList.add('active');
            document.getElementById('page-title').textContent = this.textContent.trim();
            if (section === 'dashboard') loadDashboard();
            else if (section === 'users') loadUsers();
            else if (section === 'products') loadProducts();
            else if (section === 'orders') loadOrders();
        });
    });

    // LOAD DASHBOARD
    async function loadDashboard() {
        try {
            const res = await fetch(`${API}/dashboard`, { headers: authHeaders() });
            const data = await res.json();
            const s = data.stats;
            document.getElementById('stat-users').textContent = s.totalUsers;
            document.getElementById('stat-products').textContent = s.totalProducts;
            document.getElementById('stat-orders').textContent = s.totalOrders;
            document.getElementById('stat-revenue').textContent = '₹' + s.totalRevenue.toLocaleString('en-IN');

            // Recent users
            const ru = document.getElementById('recent-users');
            if (data.recentUsers.length === 0) {
                ru.innerHTML = '<p class="loading">No users yet</p>';
            } else {
                ru.innerHTML = data.recentUsers.map(u => `
                    <div class="list-item">
                        <div class="avatar">${u.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
                        <div class="info"><strong>${u.name}</strong><small>${u.email}</small></div>
                        <span class="time">${timeAgo(u.createdAt)}</span>
                    </div>`).join('');
            }

            // Breakdown
            document.getElementById('user-breakdown').innerHTML = `
                <div class="breakdown-item"><span class="label"><span class="dot" style="background:var(--admin-primary)"></span>Email Users</span><span class="value">${s.emailUsers}</span></div>
                <div class="breakdown-item"><span class="label"><span class="dot" style="background:var(--admin-warning)"></span>Google Users</span><span class="value">${s.googleUsers}</span></div>
                <div class="breakdown-item"><span class="label"><span class="dot" style="background:var(--admin-success)"></span>Completed Orders</span><span class="value">${s.completedOrders}</span></div>
                <div class="breakdown-item"><span class="label"><span class="dot" style="background:var(--admin-danger)"></span>Pending Orders</span><span class="value">${s.pendingOrders}</span></div>`;
        } catch (err) {
            console.error('Dashboard load error:', err);
        }
    }

    // LOAD USERS
    let currentPage = 1;
    async function loadUsers(page = 1) {
        currentPage = page;
        const search = document.getElementById('user-search').value;
        const provider = document.getElementById('user-filter').value;
        try {
            const res = await fetch(`${API}/users?page=${page}&search=${encodeURIComponent(search)}&provider=${provider}`, { headers: authHeaders() });
            const data = await res.json();
            const container = document.getElementById('users-table-container');

            if (data.users.length === 0) {
                container.innerHTML = '<p class="loading">No users found</p>';
                document.getElementById('users-pagination').innerHTML = '';
                return;
            }

            container.innerHTML = `<table class="admin-table"><thead><tr>
                <th>User</th><th>Provider</th><th>Phone</th><th>Joined</th><th>Actions</th>
            </tr></thead><tbody>${data.users.map(u => `<tr>
                <td><div class="user-cell"><div class="avatar">${u.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div><div class="info"><strong>${u.name}</strong><small>${u.email}</small></div></div></td>
                <td><span class="badge ${u.provider}">${u.provider}</span></td>
                <td>${u.phone || '—'}</td>
                <td>${new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                <td class="actions-cell">
                    <button class="admin-btn sm primary view-user-btn" data-id="${u.id}"><i class="fas fa-eye"></i></button>
                    <button class="admin-btn sm danger delete-user-btn" data-id="${u.id}" data-name="${u.name}"><i class="fas fa-trash"></i></button>
                </td>
            </tr>`).join('')}</tbody></table>`;

            // Pagination
            const pg = document.getElementById('users-pagination');
            pg.innerHTML = '';
            for (let i = 1; i <= data.totalPages; i++) {
                const btn = document.createElement('button');
                btn.textContent = i;
                if (i === data.page) btn.classList.add('active');
                btn.addEventListener('click', () => loadUsers(i));
                pg.appendChild(btn);
            }

            // Attach view/delete handlers
            container.querySelectorAll('.view-user-btn').forEach(btn => {
                btn.addEventListener('click', () => viewUser(btn.dataset.id));
            });
            container.querySelectorAll('.delete-user-btn').forEach(btn => {
                btn.addEventListener('click', () => deleteUser(btn.dataset.id, btn.dataset.name));
            });
        } catch (err) { console.error('Users load error:', err); }
    }

    // Search & filter
    let searchTimeout;
    document.getElementById('user-search').addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => loadUsers(1), 400);
    });
    document.getElementById('user-filter').addEventListener('change', () => loadUsers(1));

    // VIEW USER
    async function viewUser(id) {
        const modal = document.getElementById('user-modal');
        const body = document.getElementById('user-modal-body');
        body.innerHTML = '<p class="loading">Loading user details...</p>';
        modal.style.display = 'flex';
        try {
            const res = await fetch(`${API}/users/${id}`, { headers: authHeaders() });
            const data = await res.json();
            const u = data.user;
            body.innerHTML = `
                <div class="user-detail-header">
                    <div class="user-detail-avatar">${u.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
                    <div class="user-detail-info"><h3>${u.name}</h3><p>${u.email}</p></div>
                </div>
                <div class="detail-grid">
                    <div class="detail-item"><label>First Name</label><p>${u.firstName}</p></div>
                    <div class="detail-item"><label>Last Name</label><p>${u.lastName}</p></div>
                    <div class="detail-item"><label>Phone</label><p>${u.phone || 'Not set'}</p></div>
                    <div class="detail-item"><label>Provider</label><p><span class="badge ${u.provider}">${u.provider}</span></p></div>
                    <div class="detail-item"><label>Date of Birth</label><p>${u.dob || 'Not set'}</p></div>
                    <div class="detail-item"><label>Gender</label><p>${u.gender || 'Not set'}</p></div>
                    <div class="detail-item"><label>Joined</label><p>${new Date(u.createdAt).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}</p></div>
                    <div class="detail-item"><label>Orders</label><p>${data.orders.length}</p></div>
                </div>
                ${u.addresses && u.addresses.length > 0 ? '<div style="margin-top:20px"><label style="font-size:.75rem;text-transform:uppercase;color:var(--admin-muted)">Addresses</label>' + u.addresses.map(a => `<p style="margin-top:6px;font-size:.9rem">${a.line1}, ${a.city}, ${a.state} - ${a.pincode}</p>`).join('') + '</div>' : ''}`;
        } catch (err) {
            body.innerHTML = '<p class="loading">Failed to load user details</p>';
        }
    }

    // DELETE USER
    async function deleteUser(id, name) {
        if (!confirm(`Are you sure you want to delete user "${name}"? This cannot be undone.`)) return;
        try {
            const res = await fetch(`${API}/users/${id}`, { method: 'DELETE', headers: authHeaders() });
            if (res.ok) loadUsers(currentPage);
            else alert('Failed to delete user');
        } catch { alert('Error deleting user'); }
    }

    // CLOSE MODAL
    document.getElementById('close-modal').addEventListener('click', () => {
        document.getElementById('user-modal').style.display = 'none';
    });
    document.getElementById('user-modal').addEventListener('click', function(e) {
        if (e.target === this) this.style.display = 'none';
    });

    // LOAD PRODUCTS
    async function loadProducts() {
        try {
            const res = await fetch(`${API}/products`, { headers: authHeaders() });
            const data = await res.json();
            const container = document.getElementById('products-table-container');
            if (data.products.length === 0) {
                container.innerHTML = '<p class="loading">No products found</p>';
                return;
            }
            container.innerHTML = `<table class="admin-table"><thead><tr>
                <th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th>
            </tr></thead><tbody>${data.products.map(p => `<tr>
                <td><div class="user-cell"><img src="${p.image}" alt="${p.name}" style="width:40px;height:40px;border-radius:8px;object-fit:cover;background:#1e293b" onerror="this.src='images/logo/logo.jpg'"><div class="info"><strong>${p.name}</strong><small>${p.seller || 'SwasthBazaar'}</small></div></div></td>
                <td><span class="badge email">${p.category}</span></td>
                <td>₹${p.price.toLocaleString('en-IN')}</td>
                <td>${p.stock}</td>
                <td>⭐ ${p.rating}</td>
                <td><button class="admin-btn sm danger del-prod-btn" data-id="${p._id}"><i class="fas fa-trash"></i></button></td>
            </tr>`).join('')}</tbody></table>`;
            container.querySelectorAll('.del-prod-btn').forEach(btn => {
                btn.addEventListener('click', async () => {
                    if (!confirm('Delete this product?')) return;
                    await fetch(`${API}/products/${btn.dataset.id}`, { method: 'DELETE', headers: authHeaders() });
                    loadProducts();
                });
            });
        } catch (err) { console.error('Products load error:', err); }
    }

    // LOAD ORDERS
    async function loadOrders() {
        try {
            const res = await fetch(`${API}/orders`, { headers: authHeaders() });
            const data = await res.json();
            const container = document.getElementById('orders-table-container');
            if (data.orders.length === 0) {
                container.innerHTML = '<p class="loading">No orders found</p>';
                return;
            }
            container.innerHTML = `<table class="admin-table"><thead><tr>
                <th>Order ID</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th>
            </tr></thead><tbody>${data.orders.map(o => `<tr>
                <td style="font-family:monospace;font-size:.8rem">${String(o._id).slice(-8)}</td>
                <td>${(o.items||[]).length} items</td>
                <td>₹${(o.totalAmount||0).toLocaleString('en-IN')}</td>
                <td><span class="badge ${o.status||'pending'}">${o.status||'pending'}</span></td>
                <td>${new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
            </tr>`).join('')}</tbody></table>`;
        } catch (err) { console.error('Orders load error:', err); }
    }

    // HELPERS
    function timeAgo(date) {
        const s = Math.floor((Date.now() - new Date(date)) / 1000);
        if (s < 60) return 'just now';
        if (s < 3600) return Math.floor(s/60) + 'm ago';
        if (s < 86400) return Math.floor(s/3600) + 'h ago';
        return Math.floor(s/86400) + 'd ago';
    }
});
