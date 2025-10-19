import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login-professional',
  templateUrl: './login-professional.component.html',
  styleUrls: ['./login-professional.component.css']
})
export class LoginProfessionalComponent implements OnInit {
  email = '';
  password = '';
  errorMessage = '';
  isLoading = false;

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {}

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
        case 'professional':
          if (userData.verified) {
            this.router.navigate(['/professional-dashboard']);
          } else {
            await this.auth.logout();
            throw new Error('Your professional account is pending admin verification. You will be notified once approved.');
          }
          break;
        case 'user':
          this.router.navigate(['/user-dashboard']);
          break;
        case 'admin':
          this.router.navigate(['/admin-dashboard']);
          break;
        default:
          throw new Error('Invalid professional credentials');
      }
    } catch (err: any) {
      this.errorMessage = err.message || 'Login failed. Please check your credentials and try again.';
    } finally {
      this.isLoading = false;
    }
  }
}
