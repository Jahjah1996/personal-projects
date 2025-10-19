import { Component, OnInit, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from './core/auth.service';
import { VoiceAssistantService } from './core/voice-assistant.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  title = 'silent-signals';
  isLoggedIn = false;
  userRole = '';
  userName = '';
  showLoginDropdown = false;
  showRegisterDropdown = false;
  showMobileMenu = false;
  isVoiceAssistantActive = false;

  constructor(
    public router: Router,
    private authService: AuthService,
    private voiceAssistantService: VoiceAssistantService
  ) {}

  async ngOnInit(): Promise<void> {
    // Subscribe to auth state changes
    this.authService.user$.subscribe(async user => {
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
    });

    // Subscribe to voice assistant state
    this.voiceAssistantService.isActive$.subscribe(isActive => {
      this.isVoiceAssistantActive = isActive;
    });

    // Close dropdowns on navigation
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.closeDropdowns();
      this.closeMobileMenu();
    });
  }

  // Close dropdowns when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    // Check if click is outside dropdown containers
    if (!target.closest('.dropdown-container')) {
      this.closeDropdowns();
    }

    // Check if click is outside mobile menu
    if (!target.closest('nav') && this.showMobileMenu) {
      this.closeMobileMenu();
    }
  }

  // Keyboard shortcut for voice assistant (Press 'V')
  @HostListener('document:keypress', ['$event'])
  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'v' || event.key === 'V') {
      // Only activate if not typing in an input field
      const target = event.target as HTMLElement;
      if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
        this.toggleVoiceAssistant();
      }
    }
  }

  toggleVoiceAssistant(): void {
    this.voiceAssistantService.toggle();
  }

  toggleLoginDropdown(): void {
    this.showLoginDropdown = !this.showLoginDropdown;
    if (this.showLoginDropdown) {
      this.showRegisterDropdown = false;
    }
  }

  toggleRegisterDropdown(): void {
    this.showRegisterDropdown = !this.showRegisterDropdown;
    if (this.showRegisterDropdown) {
      this.showLoginDropdown = false;
    }
  }

  closeDropdowns(): void {
    this.showLoginDropdown = false;
    this.showRegisterDropdown = false;
  }

  toggleMobileMenu(): void {
    this.showMobileMenu = !this.showMobileMenu;
  }

  closeMobileMenu(): void {
    this.showMobileMenu = false;
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.closeDropdowns();
      this.closeMobileMenu();
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
