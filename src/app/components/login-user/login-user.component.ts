// Updated login-user.component.ts with voice dictation support

import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { VoiceAssistantService } from '../../core/voice-assistant.service';

@Component({
  selector: 'app-login-user',
  templateUrl: './login-user.component.html',
  styleUrls: ['./login-user.component.css']
})
export class LoginUserComponent implements OnInit {
  @ViewChild('emailInput') emailInput!: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') passwordInput!: ElementRef<HTMLInputElement>;

  email = '';
  password = '';
  errorMessage = '';
  isLoading = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private voiceAssistant: VoiceAssistantService
  ) {}

  ngOnInit(): void {
    // Prefetch user data cache
    this.auth.prefetchUserData().catch(() => {});
  }

  // NEW: Start voice dictation for email field
  startEmailDictation(): void {
    if (this.emailInput) {
      this.voiceAssistant.startDictationForInput(
        this.emailInput.nativeElement,
        'email address'
      );
    }
  }

  // NEW: Start voice dictation for password field
  startPasswordDictation(): void {
    if (this.passwordInput) {
      this.voiceAssistant.startDictationForInput(
        this.passwordInput.nativeElement,
        'password'
      );
    }
  }

  async onSubmit(): Promise<void> {
    if (this.isLoading || !this.email || !this.password) return;

    this.errorMessage = '';
    this.isLoading = true;

    try {
      const loginPromise = this.auth.login(this.email, this.password);
      const timeoutPromise = new Promise(resolve => setTimeout(resolve, 100));

      const userData = await Promise.race([
        loginPromise,
        timeoutPromise.then(() => null)
      ]);

      if (userData) {
        this.handleSuccessfulLogin(userData);
      } else {
        const finalUserData = await loginPromise;
        this.handleSuccessfulLogin(finalUserData);
      }
    } catch (err: any) {
      this.isLoading = false;

      if (err.code === 'auth/user-not-found') {
        this.errorMessage = 'No account found with this email address.';
      } else if (err.code === 'auth/wrong-password') {
        this.errorMessage = 'Incorrect password. Please try again.';
      } else if (err.code === 'auth/invalid-email') {
        this.errorMessage = 'Invalid email address format.';
      } else if (err.code === 'auth/too-many-requests') {
        this.errorMessage = 'Too many failed attempts. Please try again later.';
      } else {
        this.errorMessage = err.message || 'Login failed. Please try again.';
      }

      // Announce error via voice
      this.voiceAssistant.speak(this.errorMessage);
    }
  }

  private handleSuccessfulLogin(userData: any): void {
    if (!userData) {
      this.errorMessage = 'Unable to retrieve user data';
      this.isLoading = false;
      return;
    }

    // Announce success
    this.voiceAssistant.speak('Login successful. Redirecting to dashboard.');

    switch (userData.role) {
      case 'user':
        this.router.navigate(['/user-dashboard']);
        break;
      case 'professional':
        if (userData.verified) {
          this.router.navigate(['/professional-dashboard']);
        } else {
          this.auth.logout();
          this.errorMessage = 'Your account is pending verification.';
          this.voiceAssistant.speak(this.errorMessage);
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
