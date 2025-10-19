import { Component, OnInit, HostListener } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from './core/auth.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
toggleLoginDropdown() {
throw new Error('Method not implemented.');
}
closeDropdowns() {
throw new Error('Method not implemented.');
}
toggleRegisterDropdown() {
throw new Error('Method not implemented.');
}
logout() {
throw new Error('Method not implemented.');
}
toggleMobileMenu() {
throw new Error('Method not implemented.');
}
closeMobileMenu() {
throw new Error('Method not implemented.');
}
  title = 'silent-signals';
isLoggedIn: any;
userRole: any;
router: any;
showLoginDropdown: any;
showRegisterDropdown: any;
userName: any;
showMobileMenu: any;
}
