// app.js

const app = {
    state: {
        users: [],
        highRiskActivities: [],
        allRiskScores: [],
        unresolvedActivities: []
    },

    init: () => {
        app.bindNavigation();
        app.bindForms();
        
        // Initial data load for default view
        app.loadDashboard();
    },

    bindNavigation: () => {
        const links = document.querySelectorAll('.nav-links a');
        links.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Update active link
                links.forEach(l => l.classList.remove('active'));
                e.currentTarget.classList.add('active');
                
                // Show requested view
                const viewId = e.currentTarget.getAttribute('data-view');
                app.switchView(`view-${viewId}`);
                
                // Load specific data based on view
                if(viewId === 'dashboard') app.loadDashboard();
                if(viewId === 'users') app.loadUsers();
            });
        });
    },

    switchView: (viewId) => {
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(viewId).classList.add('active');
        
        // Update header title
        const titles = {
            'view-dashboard': 'Dashboard Overview',
            'view-users': 'User Management',
            'view-login-sim': 'Real-time Login Simulator',
            'view-flag-activity': 'Manual Flagging System'
        };
        document.getElementById('page-title').textContent = titles[viewId] || 'SecureUPI';
    },

    bindForms: () => {
        // Create User Form
        document.getElementById('create-user-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button');
            const originalText = btn.textContent;
            btn.textContent = 'Creating...';
            btn.disabled = true;

            const userData = {
                username: document.getElementById('new-user-name').value,
                passwordHash: document.getElementById('new-user-pwd').value,
                email: document.getElementById('new-user-email').value,
                phoneNumber: document.getElementById('new-user-phone').value,
                status: 'ACTIVE'
            };

            try {
                await ApiService.createUser(userData);
                app.closeModal('createUserModal');
                e.target.reset();
                app.loadUsers(); // Refresh table
                app.showNotification('User created successfully!', 'success');
            } catch(error) {
                console.error(error);
                app.showNotification('Failed to create user', 'error');
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });

        // Auto Detect Device & IP
        document.getElementById('btn-auto-detect').addEventListener('click', async (e) => {
            if(confirm('Allow SecureUPI to access your device information and IP address?')) {
                const btn = e.currentTarget;
                const originalHtml = btn.innerHTML;
                btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
                btn.disabled = true;

                try {
                    // Fetch public IP via ipify
                    const res = await fetch('https://api.ipify.org?format=json');
                    const data = await res.json();
                    document.getElementById('login-ip').value = data.ip;

                    // Generate pseudo-device ID from user agent
                    const ua = navigator.userAgent;
                    let hash = 0;
                    for (let i = 0; i < ua.length; i++) {
                        hash = Math.imul(31, hash) + ua.charCodeAt(i) | 0;
                    }
                    const deviceId = 'DEV-' + Math.abs(hash).toString(16).toUpperCase();
                    document.getElementById('login-device').value = deviceId;
                    
                    app.showNotification('Device info and IP detected successfully.', 'success');
                } catch(error) {
                    console.error('Failed to auto-detect IP:', error);
                    app.showNotification('Failed to detect exact IP address. Please enter manually.', 'error');
                } finally {
                    btn.innerHTML = originalHtml;
                    btn.disabled = false;
                }
            }
        });

        // Simulate Login Form
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button');
            const originalText = btn.textContent;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';
            btn.disabled = true;

            const loginData = {
                username: document.getElementById('login-username').value,
                deviceId: document.getElementById('login-device').value,
                ipAddress: document.getElementById('login-ip').value
            };

            try {
                const riskScore = await ApiService.simulateLogin(loginData);
                app.displayRiskAssessment(riskScore);
            } catch(error) {
                console.error(error);
                app.showNotification('Failed to simulate login. Ensure backend is running.', 'error');
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });

        // Flag Activity Form
        document.getElementById('flag-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button');
            const originalText = btn.textContent;
            btn.textContent = 'Submitting...';
            btn.disabled = true;

            const flagData = {
                userId: document.getElementById('flag-userid').value,
                activityType: document.getElementById('flag-type').value,
                riskScore: document.getElementById('flag-score').value,
                description: document.getElementById('flag-desc').value
            };

            try {
                await ApiService.flagActivity(flagData);
                e.target.reset();
                app.showNotification('Activity flagged successfully!', 'success');
                app.loadDashboard(); // Refresh background data
            } catch(error) {
                console.error(error);
                app.showNotification('Failed to submit flag', 'error');
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });
    },

    // --- Data Loaders ---

    loadDashboard: async () => {
        try {
            const [users, highRisk, unresolved, allScores] = await Promise.all([
                ApiService.getUsers(),
                ApiService.getHighRiskActivities(50),
                ApiService.getUnresolvedActivities(),
                ApiService.getAllRiskScores().catch(() => []) // Optional dependency
            ]);

            app.state.users = users;
            app.state.highRiskActivities = highRisk;
            app.state.unresolvedActivities = unresolved;
            app.state.allRiskScores = allScores;

            app.renderDashboardStats();
            app.renderDashboardTables();
        } catch(error) {
            console.error('Error loading dashboard data:', error);
            app.showNotification('Cannot connect to API Server. Ensure Spring Boot is running on port 8080.', 'error');
        }
    },

    loadUsers: async () => {
        try {
            app.state.users = await ApiService.getUsers();
            app.renderUsersTable();
        } catch(error) {
            console.error('Error loading users:', error);
        }
    },

    // --- Renderers ---

    renderDashboardStats: () => {
        // Total Users
        document.getElementById('stat-total-users').textContent = app.state.users.length;
        
        // Unresolved
        const unresolvedEl = document.getElementById('stat-unresolved');
        unresolvedEl.textContent = app.state.unresolvedActivities.length;
        if(app.state.unresolvedActivities.length > 0) {
            unresolvedEl.classList.add('text-danger');
            unresolvedEl.parentElement.classList.add('pulse');
        } else {
            unresolvedEl.classList.remove('text-danger');
            unresolvedEl.parentElement.classList.remove('pulse');
        }

        // Avg Risk Score
        if(app.state.allRiskScores.length > 0) {
            const sum = app.state.allRiskScores.reduce((acc, curr) => acc + curr.score, 0);
            const avg = Math.round(sum / app.state.allRiskScores.length);
            document.getElementById('stat-avg-risk').textContent = avg;
        } else {
            document.getElementById('stat-avg-risk').textContent = 'N/A';
        }
    },

    renderDashboardTables: () => {
        // High Risk Table
        const tbodyHighRisk = document.querySelector('#high-risk-table tbody');
        tbodyHighRisk.innerHTML = '';
        
        if(app.state.highRiskActivities.length === 0) {
            tbodyHighRisk.innerHTML = '<tr><td colspan="6" style="text-align:center;">No high risk activities detected.</td></tr>';
        } else {
            // Sort by risk score descending, take top 5
            const top5 = [...app.state.highRiskActivities].sort((a,b) => b.riskScore - a.riskScore).slice(0, 5);
            
            top5.forEach(act => {
                const tr = document.createElement('tr');
                const badgeClass = act.status === 'RESOLVED' ? 'badge-success' : 'badge-danger';
                tr.innerHTML = `
                    <td>#${act.id}</td>
                    <td>U-${act.userId}</td>
                    <td>${act.activityType.replace(/_/g, ' ')}</td>
                    <td style="font-weight: bold; color: var(--danger);">${act.riskScore}</td>
                    <td><span class="badge ${badgeClass}">${act.status}</span></td>
                    <td>
                        ${act.status === 'UNRESOLVED' ? 
                          `<button class="btn btn-sm btn-primary" onclick="app.resolveActivity(${act.id})">Resolve</button>` : 
                          `<span style="color:var(--text-secondary)">--</span>`}
                    </td>
                `;
                tbodyHighRisk.appendChild(tr);
            });
        }

        // Recent Users Table
        const tbodyUsers = document.querySelector('#dashboard-users-table tbody');
        tbodyUsers.innerHTML = '';
        
        // Show last 5 users
        const recentUsers = [...app.state.users].reverse().slice(0, 5);
        
        recentUsers.forEach(user => {
            const tr = document.createElement('tr');
            const badgeClass = user.status === 'ACTIVE' ? 'badge-success' : 'badge-danger';
            tr.innerHTML = `
                <td>${user.id}</td>
                <td>${user.username}</td>
                <td><span class="badge ${badgeClass}">${user.status}</span></td>
            `;
            tbodyUsers.appendChild(tr);
        });
    },

    renderUsersTable: () => {
        const tbody = document.querySelector('#users-table tbody');
        tbody.innerHTML = '';

        if(app.state.users.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">No users found. Create one.</td></tr>';
            return;
        }

        app.state.users.forEach(user => {
            const tr = document.createElement('tr');
            const badgeClass = user.status === 'ACTIVE' ? 'badge-success' : (user.status === 'SUSPENDED' ? 'badge-danger' : 'badge-warning');
            const toggleStatus = user.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
            const toggleIcon = user.status === 'ACTIVE' ? 'fa-ban' : 'fa-check';
            
            tr.innerHTML = `
                <td>#${user.id}</td>
                <td style="font-weight: 500;">${user.username}</td>
                <td>${user.email || 'N/A'}</td>
                <td>${user.phoneNumber || 'N/A'}</td>
                <td><span class="badge ${badgeClass}">${user.status}</span></td>
                <td>
                    <button class="btn btn-sm" onclick="app.toggleUserStatus(${user.id}, '${toggleStatus}')" title="Change to ${toggleStatus}">
                        <i class="fa-solid ${toggleIcon}"></i> ${user.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    displayRiskAssessment: (result) => {
        const resultCard = document.getElementById('login-result');
        const scoreVal = document.getElementById('result-score');
        const statusEl = document.getElementById('result-status');
        const factorsUl = document.getElementById('result-factors');
        
        resultCard.style.display = 'block';
        
        // Animate Score
        let currentScore = 0;
        const targetScore = result.score;
        const interval = setInterval(() => {
            if(currentScore >= targetScore) {
                clearInterval(interval);
                scoreVal.textContent = targetScore;
            } else {
                currentScore += Math.ceil((targetScore - currentScore) / 5) || 1;
                scoreVal.textContent = currentScore;
            }
        }, 30);

        // Set Status
        statusEl.className = 'score-status';
        let statusText = 'Safe Login';
        let colorClass = 'status-safe';
        
        if(targetScore >= 70) {
            statusText = 'CRITICAL RISK - Login Blocked';
            colorClass = 'status-danger';
        } else if (targetScore >= 30) {
            statusText = 'Moderate Risk - Challenge Sent';
            colorClass = 'status-warning';
        }
        
        statusEl.classList.add(colorClass);
        statusEl.textContent = statusText;

        // Set Factors
        factorsUl.innerHTML = '';
        if(result.riskFactors && result.riskFactors.length > 0) {
            result.riskFactors.forEach(factor => {
                const li = document.createElement('li');
                li.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color:var(--warning); margin-right:8px;"></i> ${factor}`;
                factorsUl.appendChild(li);
            });
        } else {
            factorsUl.innerHTML = '<li style="border-left-color: var(--success);"><i class="fa-solid fa-check" style="color:var(--success); margin-right:8px;"></i> Clean login pattern detected</li>';
        }
    },

    // --- Actions ---

    toggleUserStatus: async (userId, newStatus) => {
        if(!confirm(`Are you sure you want to change user #${userId} status to ${newStatus}?`)) return;
        try {
            await ApiService.updateUserStatus(userId, newStatus);
            app.loadUsers(); // refresh
            app.showNotification(`User status updated to ${newStatus}`, 'success');
        } catch(error) {
            console.error(error);
            app.showNotification('Failed to update user status', 'error');
        }
    },

    resolveActivity: async (activityId) => {
        try {
            await ApiService.resolveActivity(activityId);
            app.loadDashboard(); // Refresh
            app.showNotification('Activity marked as resolved', 'success');
        } catch(error) {
            console.error(error);
            app.showNotification('Failed to resolve activity', 'error');
        }
    },

    // --- UI Helpers ---

    openModal: (id) => {
        const modal = document.getElementById(id);
        modal.style.display = 'flex';
        // Minor delay to allow display:flex to apply before adding transition class
        setTimeout(() => modal.classList.add('show'), 10);
    },

    closeModal: (id) => {
        const modal = document.getElementById(id);
        modal.classList.remove('show');
        setTimeout(() => modal.style.display = 'none', 300); // match transition duration
    },

    showNotification: (message, type = 'info') => {
        // Simple distinct alert system, could be upgraded to a toast
        alert(`${type.toUpperCase()}: ${message}`);
    }
};

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', app.init);
