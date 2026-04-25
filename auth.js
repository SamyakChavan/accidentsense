// Add this at the VERY TOP of auth.js
// Ensure auth doesn't conflict with sidebar
if (typeof window !== 'undefined') {
    console.log("auth.js loaded");
}
// Authentication Service
class AuthService {
    constructor() {
        this.auth = auth;
        this.db = database;
        this.currentUser = null;
        this.redirectCallback = null;
        
        // Listen to auth state changes
        this.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
            if (user) {
                console.log('User logged in:', user.email);
                // Call callback instead of auto-redirecting
                if (this.redirectCallback) {
                    this.redirectCallback(user);
                }
            } else {
                console.log('User logged out');
                // Call callback instead of auto-redirecting
                if (this.redirectCallback) {
                    this.redirectCallback(null);
                }
            }
        });
    }

    // Set callback for auth state changes
    onAuthStateChanged(callback) {
        this.redirectCallback = callback;
    }

    // Email/Password Signup
    async signUpWithEmail(email, password, fullName) {
        try {
            const userCredential = await this.auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Store additional user data in Realtime Database
            await this.db.ref('users/' + user.uid).set({
                fullName: fullName,
                email: email,
                createdAt: Date.now(),
                role: 'user',
                incidentsCount: 0
            });
            
            // Update profile
            await user.updateProfile({
                displayName: fullName
            });
            
            this.showSuccess('Account created successfully!');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
            
            return { success: true, user };
        } catch (error) {
            this.showError(this.getErrorMessage(error.code));
            return { success: false, error: error.message };
        }
    }

    // Email/Password Login
    async loginWithEmail(email, password) {
        try {
            const userCredential = await this.auth.signInWithEmailAndPassword(email, password);
            this.showSuccess('Login successful!');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
            return { success: true, user: userCredential.user };
        } catch (error) {
            this.showError(this.getErrorMessage(error.code));
            return { success: false, error: error.message };
        }
    }

    // Google Sign In
    async signInWithGoogle() {
        try {
            const provider = new firebase.auth.GoogleAuthProvider();
            provider.addScope('profile');
            provider.addScope('email');
            
            const result = await this.auth.signInWithPopup(provider);
            const user = result.user;
            
            // Check if user exists in Realtime Database
            const userSnapshot = await this.db.ref('users/' + user.uid).once('value');
            if (!userSnapshot.exists()) {
                await this.db.ref('users/' + user.uid).set({
                    fullName: user.displayName,
                    email: user.email,
                    photoURL: user.photoURL,
                    createdAt: Date.now(),
                    role: 'user',
                    incidentsCount: 0
                });
            }
            
            this.showSuccess('Google login successful!');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
            
            return { success: true, user };
        } catch (error) {
            this.showError(this.getErrorMessage(error.code));
            return { success: false, error: error.message };
        }
    }

    // Logout
    async logout() {
        try {
            await this.auth.signOut();
            this.showSuccess('Logged out successfully');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1000);
            return { success: true };
        } catch (error) {
            this.showError(this.getErrorMessage(error.code));
            return { success: false, error: error.message };
        }
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Helper: Show error message
    showError(message) {
        const errorDiv = document.getElementById('errorMessage');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 5000);
        } else {
            alert(message);
        }
    }

    // Helper: Show success message
    showSuccess(message) {
        const successDiv = document.getElementById('successMessage');
        if (successDiv) {
            successDiv.textContent = message;
            successDiv.style.display = 'block';
            setTimeout(() => {
                successDiv.style.display = 'none';
            }, 3000);
        }
    }

    // Get user-friendly error messages
    getErrorMessage(errorCode) {
        const errors = {
            'auth/invalid-email': 'Invalid email address format.',
            'auth/user-disabled': 'This account has been disabled.',
            'auth/user-not-found': 'No account found with this email.',
            'auth/wrong-password': 'Incorrect password.',
            'auth/email-already-in-use': 'An account already exists with this email.',
            'auth/weak-password': 'Password should be at least 6 characters.',
            'auth/operation-not-allowed': 'This login method is not enabled.',
            'auth/network-request-failed': 'Network error. Please check your connection.',
            'auth/popup-closed-by-user': 'Sign-in popup was closed before completion.'
        };
        return errors[errorCode] || `Authentication error: ${errorCode}`;
    }
}

// Initialize auth service
const authService = new AuthService();

// DOM Elements and Event Listeners (only if on login page)
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're on login page
    if (window.location.pathname.includes('login.html')) {
        const loginForm = document.getElementById('loginForm');
        const signupForm = document.getElementById('signupForm');
        const switchToSignup = document.getElementById('switchToSignup');
        const switchToLogin = document.getElementById('switchToLogin');
        const loginBtn = document.getElementById('loginBtn');
        const signupBtn = document.getElementById('signupBtn');
        const googleLogin = document.getElementById('googleLogin');
        const googleSignup = document.getElementById('googleSignup');

        if (switchToSignup) {
            switchToSignup.addEventListener('click', () => {
                loginForm.style.display = 'none';
                signupForm.style.display = 'block';
            });
        }

        if (switchToLogin) {
            switchToLogin.addEventListener('click', () => {
                signupForm.style.display = 'none';
                loginForm.style.display = 'block';
            });
        }

        if (loginBtn) {
            loginBtn.addEventListener('click', async () => {
                const email = document.getElementById('loginEmail').value;
                const password = document.getElementById('loginPassword').value;
                
                if (!email || !password) {
                    authService.showError('Please enter both email and password');
                    return;
                }
                
                loginBtn.disabled = true;
                loginBtn.innerHTML = '<span class="loading"></span> Logging in...';
                
                await authService.loginWithEmail(email, password);
                
                loginBtn.disabled = false;
                loginBtn.innerHTML = 'Log in';
            });
        }

        if (signupBtn) {
            signupBtn.addEventListener('click', async () => {
                const name = document.getElementById('signupName').value;
                const email = document.getElementById('signupEmail').value;
                const password = document.getElementById('signupPassword').value;
                const confirmPassword = document.getElementById('signupConfirmPassword').value;
                
                if (!name || !email || !password) {
                    authService.showError('Please fill in all fields');
                    return;
                }
                
                if (password !== confirmPassword) {
                    authService.showError('Passwords do not match');
                    return;
                }
                
                if (password.length < 6) {
                    authService.showError('Password must be at least 6 characters');
                    return;
                }
                
                signupBtn.disabled = true;
                signupBtn.innerHTML = '<span class="loading"></span> Creating account...';
                
                await authService.signUpWithEmail(email, password, name);
                
                signupBtn.disabled = false;
                signupBtn.innerHTML = 'Continue';
            });
        }

        if (googleLogin) {
            googleLogin.addEventListener('click', () => authService.signInWithGoogle());
        }
        if (googleSignup) {
            googleSignup.addEventListener('click', () => authService.signInWithGoogle());
        }
    }
});