import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-admin',
  templateUrl: './login-admin.component.html',
  styleUrls: ['./login-admin.component.css']
})
export class LoginAdminComponent implements OnInit {
  email = '';
  password = '';
  errorMessage = '';
  isLoading = false;
  showPassword = false;

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {}

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  async onSubmit(): Promise<void> {
    if (this.isLoading || !this.email || !this.password) return;

    this.errorMessage = '';
    this.isLoading = true;

    try {
      const userData = await this.auth.login(this.email, this.password);

      if (!userData) {
        throw new Error('Unable to retrieve user data');
      }

      switch (userData.role) {
        case 'admin':
          this.router.navigate(['/admin-dashboard']);
          break;
        case 'user':
          this.router.navigate(['/user-dashboard']);
          break;
        case 'professional':
          if (userData.verified) {
            this.router.navigate(['/professional-dashboard']);
          } else {
            await this.auth.logout();
            throw new Error('Your account is pending verification. Please wait for admin approval.');
          }
          break;
        default:
          throw new Error('Access denied. Admin credentials required.');
      }
    } catch (err: any) {
      this.errorMessage = err.message || 'Login failed. Please check your credentials and try again.';
    } finally {
      this.isLoading = false;
    }
  }
}
