import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register-user',
  templateUrl: './register-user.component.html',
  styleUrls: ['./register-user.component.css']
})
export class RegisterUserComponent implements OnInit {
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
      parish: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required]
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

      try {
        const { email, password, fullName, parish } = this.registerForm.value;
        await this.authService.registerUser(email, password, { fullName, parish });


        // Navigate to login page after successful registration
        alert('Registration successful! Please login with your credentials.');
        this.router.navigate(['/login-user']);
      } catch (error: any) {
        console.error('Registration error:', error);

        if (error.code === 'auth/email-already-in-use') {
          this.errorMessage = 'This email is already registered';
        } else if (error.code === 'auth/invalid-email') {
          this.errorMessage = 'Invalid email address';
        } else if (error.code === 'auth/weak-password') {
          this.errorMessage = 'Password is too weak';
        } else {
          this.errorMessage = error.message || 'Registration failed. Please try again.';
        }

        this.isLoading = false;
      }
    }
  }
}
