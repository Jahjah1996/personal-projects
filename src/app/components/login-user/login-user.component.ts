import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-user',
  templateUrl: './login-user.component.html',
  styleUrls: ['./login-user.component.css']
})
export class LoginUserComponent implements OnInit {
  email = '';
  password = '';
  errorMessage = '';
  isLoading = false;

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Prefetch user data cache to speed up dashboard loading
    this.auth.prefetchUserData().catch(() => {});
  }

  async onSubmit(): Promise<void> {
    if (this.isLoading || !this.email || !this.password) return;

    this.errorMessage = '';
    this.isLoading = true;

    try {
      // Start login process
      const loginPromise = this.auth.login(this.email, this.password);

      // Optimistically navigate after a short delay
      const timeoutPromise = new Promise(resolve => setTimeout(resolve, 100));

      // Wait for either login or timeout
      const userData = await Promise.race([
        loginPromise,
        timeoutPromise.then(() => null)
      ]);

      // If we got user data immediately, use it
      if (userData) {
        this.handleSuccessfulLogin(userData);
      } else {
        // Otherwise wait for the login to complete
        const finalUserData = await loginPromise;
        this.handleSuccessfulLogin(finalUserData);
      }
    } catch (err: any) {
      this.isLoading = false;

      // User-friendly error messages
      if (err.code === 'auth/user-not-found') {
        this.errorMessage = 'No account found with this email address.';
      } else if (err.code === 'auth/wrong-password') {
        this.errorMessage = 'Incorrect password. Please try again.';
      } else if (err.code === 'auth/invalid-email') {
        this.errorMessage = 'Invalid email address format.';
      } else if (err.code === 'auth/too-many-requests') {
        this.errorMessage = 'Too many failed attempts. Please try again later.';
      } else {
        this.errorMessage = err.message || 'Login failed. Please check your credentials and try again.';
      }
    }
  }

  private handleSuccessfulLogin(userData: any): void {
    if (!userData) {
      this.errorMessage = 'Unable to retrieve user data';
      this.isLoading = false;
      return;
    }

    // Navigate based on role
    switch (userData.role) {
      case 'user':
        this.router.navigate(['/user-dashboard']);
        break;
      case 'professional':
        if (userData.verified) {
          this.router.navigate(['/professional-dashboard']);
        } else {
          this.auth.logout();
          this.errorMessage = 'Your account is pending verification. Please wait for admin approval.';
          this.isLoading = false;
        }
        break;
      case 'admin':
        this.router.navigate(['/admin-dashboard']);
        break;
      default:
        this.errorMessage = 'Invalid user credentials';
        this.isLoading = false;
    }
  }
}
