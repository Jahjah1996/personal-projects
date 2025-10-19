import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Promise<boolean> {
    // Check if user is logged in
    const user = this.authService.currentUser;

    if (!user) {
      this.router.navigate(['/login-admin']);
      return false;
    }

    try {
      // Get user data
      const userData = await this.authService.getUserData();

      if (!userData) {
        this.router.navigate(['/login-admin']);
        return false;
      }

      // Check if user is admin
      if (userData.role === 'admin') {
        return true;
      }

      // Not an admin - redirect to their appropriate dashboard
      console.warn('User is not an admin');
      if (userData.role === 'user') {
        this.router.navigate(['/user-dashboard']);
      } else if (userData.role === 'professional') {
        this.router.navigate(['/professional-dashboard']);
      } else {
        this.router.navigate(['/']);
      }

      return false;
    } catch (error) {
      console.error('Error in AdminGuard:', error);
      this.router.navigate(['/login-admin']);
      return false;
    }
  }
}
