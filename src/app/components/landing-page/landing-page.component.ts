import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.css']
})
export class LandingPageComponent implements OnInit {
  isLoggedIn = false;
  userName = '';

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.user$.subscribe(async user => {
      this.isLoggedIn = !!user;
      if (user) {
        try {
          const userData = await this.authService.getUserData();
          this.userName = userData?.fullName || 'User';
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }
    });
  }

  navigateToUserRegister(): void {
    this.router.navigate(['/register-user']);
  }

  navigateToProfessionalRegister(): void {
    this.router.navigate(['/register-professional']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login-user']);
  }

  navigateToResources(): void {
    this.router.navigate(['/resources']);
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
