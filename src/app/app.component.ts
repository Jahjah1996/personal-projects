import { Component, OnInit, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from './core/auth.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'Silent Signals';
  isLoggedIn = false;
  userName = '';
  userRole = '';
  showLoginDropdown = false;
  showRegisterDropdown = false;
  showMobileMenu = false;
  isInitialized = false;

  constructor(
    private authService: AuthService,
    public router: Router
  ) {}

  ngOnInit(): void {
    // Wait for auth state to be restored from Firebase
    this.authService.user$.subscribe(async (user: any) => {
      this.isLoggedIn = !!user;

      if (user) {
        try {
          const userData = await this.authService.getUserData();
          this.userName = userData?.fullName || 'User';
          this.userRole = userData?.role || '';
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      } else {
        this.userName = '';
        this.userRole = '';
      }

      this.isInitialized = true;
    });

    // Update page titles for better accessibility
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        if (!this.isInitialized) {
          this.isInitialized = true;
        }
        this.announceRouteChange();
      });
  }

  private announceRouteChange(): void {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = `Navigated to ${document.title}`;
    document.body.appendChild(announcement);

    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }

  toggleLoginDropdown(): void {
    this.showLoginDropdown = !this.showLoginDropdown;
    this.showRegisterDropdown = false;
  }

  toggleRegisterDropdown(): void {
    this.showRegisterDropdown = !this.showRegisterDropdown;
    this.showLoginDropdown = false;
  }

  closeDropdowns(): void {
    this.showLoginDropdown = false;
    this.showRegisterDropdown = false;
  }

  toggleMobileMenu(): void {
    this.showMobileMenu = !this.showMobileMenu;

    if (this.showMobileMenu) {
      setTimeout(() => this.trapFocusInMobileMenu(), 100);
    }
  }

  closeMobileMenu(): void {
    this.showMobileMenu = false;
  }

  private trapFocusInMobileMenu(): void {
    const mobileMenu = document.getElementById('mobile-menu');
    if (!mobileMenu) return;

    const focusableElements = mobileMenu.querySelectorAll(
      'a[href], button:not([disabled])'
    );

    if (focusableElements.length > 0) {
      (focusableElements[0] as HTMLElement).focus();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.dropdown-container')) {
      this.closeDropdowns();
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event: KeyboardEvent): void {
    this.closeDropdowns();
    if (this.showMobileMenu) {
      this.closeMobileMenu();
    }
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.router.navigate(['/']);
      this.announceMessage('You have been logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      this.announceMessage('Logout failed. Please try again');
    }
  }

  private announceMessage(message: string): void {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    document.body.appendChild(announcement);

    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 3000);
  }
}
