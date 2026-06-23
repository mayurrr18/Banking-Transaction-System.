
const API_BASE = '/api';
 
// JWT Token Helpers
function getToken() {
    return localStorage.getItem('jwt');
}
 
function setToken(token) {
    localStorage.setItem('jwt', token);
}
 
function clearToken() {
    localStorage.removeItem('jwt');
}
 
function authHeader() {
    const token = getToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}
 
// Toast Notification Manager
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    toast.innerHTML = `
        <i class="fa-solid ${icon} toast-icon"></i>
        <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    
    // Auto remove
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}
 
// Global Application State
const AppState = {
    user: null,
    accounts: [],
    currentAccount: null,
    
    // Transition to Dashboard
    enterDashboard(user) {
        this.user = user;
        
        // Update user elements
        document.getElementById('user-display-name').textContent = user.fullName;
        document.getElementById('user-display-username').textContent = `@${user.username}`;
        
        // Generate avatar letters
        const nameParts = user.fullName.split(' ');
        const initials = nameParts.map(p => p[0]).join('').substring(0, 2).toUpperCase();
        document.getElementById('avatar-letters').textContent = initials;
        
        // Set welcome message
        const welcome = document.getElementById('welcome-message');
        const hr = new Date().getHours();
        let greeting = 'Welcome back';
        if (hr < 12) greeting = 'Good morning';
        else if (hr < 18) greeting = 'Good afternoon';
        else greeting = 'Good evening';
        welcome.textContent = `${greeting}, ${nameParts[0]}!`;
        
        // Toggle view
        document.getElementById('auth-section').classList.add('hidden');
        document.getElementById('dashboard-section').classList.remove('hidden');
        
        // Initialize dashboard operations
        if (window.Dashboard && typeof window.Dashboard.init === 'function') {
            window.Dashboard.init();
        }
    },
    
    // Transition to Login/Register Screen
    exitDashboard() {
        this.user = null;
        this.accounts = [];
        this.currentAccount = null;
        
        document.getElementById('dashboard-section').classList.add('hidden');
        document.getElementById('auth-section').classList.remove('hidden');
        
        // Clear forms
        document.getElementById('login-form').reset();
        document.getElementById('register-form').reset();
    }
};
 
// Check Session on Startup
document.addEventListener('DOMContentLoaded', () => {
    initAuthListeners();
    checkSession();
});
 
// Setup Auth Forms & Listeners
function initAuthListeners() {
    const toRegisterBtn = document.getElementById('to-register');
    const toLoginBtn = document.getElementById('to-login');
    const loginContainer = document.getElementById('login-container');
    const registerContainer = document.getElementById('register-container');
    
    // Switch between forms
    toRegisterBtn.addEventListener('click', (e) => {
        e.preventDefault();
        loginContainer.classList.remove('active');
        setTimeout(() => {
            loginContainer.style.display = 'none';
            registerContainer.style.display = 'block';
            setTimeout(() => registerContainer.classList.add('active'), 50);
        }, 300);
    });
    
    toLoginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        registerContainer.classList.remove('active');
        setTimeout(() => {
            registerContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            setTimeout(() => loginContainer.classList.add('active'), 50);
        }, 300);
    });
    
    // Toggle Password Visibility
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', function() {
            const input = this.previousElementSibling;
            if (input.type === 'password') {
                input.type = 'text';
                this.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
            } else {
                input.type = 'password';
                this.innerHTML = '<i class="fa-regular fa-eye"></i>';
            }
        });
    });
    
    // Handle Registration Submit
    const registerForm = document.getElementById('register-form');
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fullName = document.getElementById('reg-fullname').value;
        const email = document.getElementById('reg-email').value;
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        
        try {
            const response = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, username, password })
            });
            
            const data = await response.json();
            if (response.ok) {
                showToast('Registration successful! Please log in.', 'success');
                registerForm.reset();
                // Trigger form toggle
                toLoginBtn.click();
            } else {
                showToast(data.error || 'Registration failed', 'error');
            }
        } catch (error) {
            showToast('Network error, please try again.', 'error');
            console.error(error);
        }
    });
 
    // Handle Login Submit
    const loginForm = document.getElementById('login-form');
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        
        try {
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            if (response.ok) {
                setToken(data.token);
                showToast('Signed in successfully!', 'success');
                AppState.enterDashboard(data.user);
            } else {
                showToast(data.error || 'Authentication failed', 'error');
            }
        } catch (error) {
            showToast('Network error, please try again.', 'error');
            console.error(error);
        }
    });
    
    // Handle Logout
    document.getElementById('logout-btn').addEventListener('click', async () => {
        try {
            const response = await fetch(`${API_BASE}/auth/logout`, {
                method: 'POST',
                headers: { ...authHeader() }
            });
            if (response.ok) {
                clearToken();
                showToast('Logged out successfully', 'success');
                AppState.exitDashboard();
            } else {
                showToast('Logout failed', 'error');
            }
        } catch (error) {
            showToast('Network error', 'error');
        }
    });
}
 
// Check Active Session
async function checkSession() {
    const token = getToken();
    if (!token) return;
 
    try {
        const response = await fetch(`${API_BASE}/auth/me`, {
            headers: { ...authHeader() }
        });
        if (response.ok) {
            const user = await response.json();
            AppState.enterDashboard(user);
        } else {
            // Token is invalid or expired — clear it
            clearToken();
        }
    } catch (e) {
        console.log('No active session.');
    }
}
 