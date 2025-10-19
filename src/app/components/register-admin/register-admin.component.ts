import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register-admin',
  templateUrl: './register-admin.component.html',
  styleUrls: ['./register-admin.component.css']
})
export class RegisterAdminComponent implements OnInit {
  registerForm!: FormGroup;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      fullName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
      adminCode: ['', Validators.required]
    });
  }

  get passwordMismatch(): boolean {
    const password = this.registerForm.get('password')?.value;
    const confirmPassword = this.registerForm.get('confirmPassword')?.value;
    return password !== confirmPassword && confirmPassword !== '';
  }

  async onSubmit(): Promise<void> {
    if (this.registerForm.valid && !this.passwordMismatch && !this.isLoading) {
      this.isLoading = true;
      this.errorMessage = '';

      // Verify admin code
      const adminCode = this.registerForm.get('adminCode')?.value;
      if (adminCode !== 'MOH-ADMIN-2025') {
        this.errorMessage = 'Invalid admin code';
        this.isLoading = false;
        return;
      }

      try {
        const { email, password, fullName } = this.registerForm.value;
        await this.authService.registerAdmin(email, password, { fullName });


        alert('Admin account created successfully! Please login.');
        this.router.navigate(['/login-user']); // Admins use same login as users
      } catch (error: any) {
        if (error.code === 'auth/email-already-in-use') {
          this.errorMessage = 'This email is already registered';
        } else {
          this.errorMessage = error.message || 'Registration failed. Please try again.';
        }
        console.error('Registration error:', error);
        this.isLoading = false;
      }
    }
  }
}
