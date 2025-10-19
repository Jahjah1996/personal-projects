import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Promise<boolean> {
    try {
      // First check if there's a current Firebase user
      const currentUser = this.authService.currentUser;

      if (!currentUser) {
        // Wait a moment for Firebase auth state to restore on refresh
        await this.waitForAuthState();

        if (!this.authService.currentUser) {
          this.router.navigate(['/login-user'], {
            queryParams: { returnUrl: state.url }
          });
          return false;
        }
      }

      const requiredRole = route.data['role'];

      if (!requiredRole) {
        return true;
      }

      const userData = await this.authService.getUserData();

      if (!userData) {
        this.router.navigate(['/login-user']);
        return false;
      }

      if (userData.role === requiredRole) {
        if (requiredRole === 'professional' && !userData.verified) {
          alert('Your professional account is pending admin verification.');
          await this.authService.logout();
          this.router.navigate(['/']);
          return false;
        }
        return true;
      }

      this.redirectBasedOnRole(userData.role);
      return false;

    } catch (error) {
      console.error('Auth Guard Error:', error);
      this.router.navigate(['/login-user']);
      return false;
    }
  }

  /**
   * Wait for Firebase auth state to be restored (max 3 seconds)
   */
  private waitForAuthState(): Promise<void> {
    return new Promise((resolve) => {
      let attempts = 0;
      const maxAttempts = 30; // 3 seconds total (30 * 100ms)

      const checkAuth = setInterval(() => {
        attempts++;

        if (this.authService.currentUser || attempts >= maxAttempts) {
          clearInterval(checkAuth);
          resolve();
        }
      }, 100);
    });
  }

  private redirectBasedOnRole(role: string): void {
    const routes: { [key: string]: string } = {
      'user': '/user-dashboard',
      'professional': '/professional-dashboard',
      'admin': '/admin-dashboard'
    };

    this.router.navigate([routes[role] || '/']);
  }
}
