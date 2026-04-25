// Authentication Service
class AuthService {
    constructor() {
        this.auth = auth;
        this.db = db;
        this.currentUser = null;
        
        // Listen to auth state changes
        this.auth.onAuthStateChanged((user) => {
            this.currentUser = user;
            if (user) {
                console.log('User logged in:', user.email);
                // Redirect to main app if on login page
                if (window.location.pathname.includes('login.html') || 
                    window.location.pathname === '/' || 
                    window.location.pathname === '/index.html') {
                    window.location.href = 'index.html';
                }
            } else {
                console.log('User logged out');
                // Redirect to login if on protected page
                if (!window.location.pathname.includes('login.html')) {
                    window.location.href = 'login.html';
                }
            }
        });
    }

    // Email/Password Signup
    async signUpWithEmail(email, password, fullName) {
        try {
            const userCredential = await this.auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Store additional user data in Firestore
            await this.db.collection('users').doc(user.uid).set({
                fullName: fullName,
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                role: 'user',
                incidentsCount: 0
            });
            
            // Update profile
            await user.updateProfile({
                displayName: fullName
            });
            
            this.showSuccess('Account created successfully! Redirecting...');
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
            this.showSuccess('Login successful! Redirecting...');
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
            
            // Check if user exists in Firestore
            const userDoc = await this.db.collection('users').doc(user.uid).get();
            if (!userDoc.exists) {
                await this.db.collection('users').doc(user.uid).set({
                    fullName: user.displayName,
                    email: user.email,
                    photoURL: user.photoURL,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    role: 'user',
                    incidentsCount: 0
                });
            }
            
            this.showSuccess('Google login successful! Redirecting...');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
            
            return { success: true, user };
        } catch (error) {
            this.showError(this.getErrorMessage(error.code));
            return { success: false, error: error.message };
        }
    }

    // Phone Number Sign In
    async signInWithPhone(phoneNumber) {
        try {
            // For phone auth, you need to set up reCAPTCHA verifier
            const recaptcha = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
                size: 'invisible'
            });
            
            const confirmationResult = await this.auth.signInWithPhoneNumber(phoneNumber, recaptcha);
            // Store confirmationResult for verification code entry
            window.confirmationResult = confirmationResult;
            
            // Prompt for verification code (you can create a modal for this)
            const verificationCode = prompt('Enter the verification code sent to your phone:');
            const result = await confirmationResult.confirm(verificationCode);
            
            this.showSuccess('Phone login successful!');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
            
            return { success: true, user: result.user };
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

    // Reset password
    async resetPassword(email) {
        try {
            await this.auth.sendPasswordResetEmail(email);
            this.showSuccess('Password reset email sent! Check your inbox.');
            return { success: true };
        } catch (error) {
            this.showError(this.getErrorMessage(error.code));
            return { success: false, error: error.message };
        }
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
            'auth/popup-closed-by-user': 'Sign-in popup was closed before completion.',
            'auth/phone-number-not-verified': 'Phone number not verified.'
        };
        return errors[errorCode] || `Authentication error: ${errorCode}`;
    }
}

// Initialize auth service
const authService = new AuthService();

// DOM Elements and Event Listeners (only if on login page)
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're on login page
    if (window.location.pathname.includes('login.html') || 
        window.location.pathname === '/' || 
        window.location.pathname === '/index.html') {
        
        // Elements
        const loginForm = document.getElementById('loginForm');
        const signupForm = document.getElementById('signupForm');
        const switchToSignup = document.getElementById('switchToSignup');
        const switchToLogin = document.getElementById('switchToLogin');
        const loginBtn = document.getElementById('loginBtn');
        const signupBtn = document.getElementById('signupBtn');
        const googleLogin = document.getElementById('googleLogin');
        const googleSignup = document.getElementById('googleSignup');
        const phoneLogin = document.getElementById('phoneLogin');
        const sidebarLogout = document.getElementById('sidebarLogout');
        const sidebarNewChat = document.getElementById('sidebarNewChat');

        // Switch to signup
        if (switchToSignup) {
            switchToSignup.addEventListener('click', () => {
                loginForm.style.display = 'none';
                signupForm.style.display = 'block';
            });
        }

        // Switch to login
        if (switchToLogin) {
            switchToLogin.addEventListener('click', () => {
                signupForm.style.display = 'none';
                loginForm.style.display = 'block';
            });
        }

        // Email login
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

        // Email signup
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

        // Google login/signup
        if (googleLogin) {
            googleLogin.addEventListener('click', () => authService.signInWithGoogle());
        }
        if (googleSignup) {
            googleSignup.addEventListener('click', () => authService.signInWithGoogle());
        }

        // Phone login
        if (phoneLogin) {
            phoneLogin.addEventListener('click', () => {
                const phoneNumber = prompt('Enter your phone number with country code (e.g., +1234567890):');
                if (phoneNumber) {
                    authService.signInWithPhone(phoneNumber);
                }
            });
        }

        // Logout
        if (sidebarLogout) {
            sidebarLogout.addEventListener('click', () => authService.logout());
        }

        // New chat button
        if (sidebarNewChat && window.location.pathname.includes('index.html')) {
            sidebarNewChat.addEventListener('click', () => {
                // Reset current analysis
                if (window.resetAnalysis) {
                    window.resetAnalysis();
                }
            });
        }
    }
});