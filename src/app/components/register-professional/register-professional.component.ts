import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register-professional',
  templateUrl: './register-professional.component.html',
  styleUrls: ['./register-professional.component.css']
})
export class RegisterProfessionalComponent implements OnInit {
  registerForm!: FormGroup;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      fullName: ['', Validators.required],
      licenseId: ['', Validators.required],
      specialization: ['', Validators.required],
      experience: ['', [Validators.required, Validators.min(0)]],
      parish: ['', Validators.required],
      contactNumber: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      bio: ['']
    });
  }

  async onSubmit(): Promise<void> {
  if (this.registerForm.valid && !this.isLoading) {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const { email, password, ...professionalData } = this.registerForm.value;
      await this.authService.registerProfessional(email, password, professionalData);

      this.successMessage = 'Application submitted! Awaiting admin verification...';

      setTimeout(() => {
        // ✅ Navigate to professional dashboard (they'll see pending message)
        this.router.navigate(['/professional-dashboard']);
      }, 2000);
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
  }}
