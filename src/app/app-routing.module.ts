import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

// Components
import { LandingPageComponent } from './components/landing-page/landing-page.component';
import { RegisterUserComponent } from './components/register-user/register-user.component';
import { LoginUserComponent } from './components/login-user/login-user.component';
import { RegisterProfessionalComponent } from './components/register-professional/register-professional.component';
import { LoginProfessionalComponent } from './components/login-professional/login-professional.component';
import { UserDashboardComponent } from './components/user-dashboard/user-dashboard.component';
import { MoodTrackerComponent } from './components/mood-tracker/mood-tracker.component';
import { SearchProfessionalComponent } from './components/search-professional/search-professional.component';
import { ChatSessionComponent } from './components/chat-session/chat-session.component';
import { ResourcesComponent } from './components/resources/resources.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { LoginAdminComponent } from './components/login-admin/login-admin.component';
import { RegisterAdminComponent } from './components/register-admin/register-admin.component';
import { ProfessionalDashboardComponent } from './components/professional-dashboard/professional-dashboard.component';
import { ForumsComponent } from './components/forums/forums.component';

// Guards
import { AuthGuard } from './guards/auth.guard';

const routes: Routes = [
  // ==================== PUBLIC ROUTES ====================
  {
    path: '',
    component: LandingPageComponent,
    data: { title: 'Welcome - Silent Signal JA' }
  },
  {
    path: 'register-user',
    component: RegisterUserComponent,
    data: { title: 'User Registration - Silent Signal JA' }
  },
  {
    path: 'login-user',
    component: LoginUserComponent,
    data: { title: 'User Login - Silent Signal JA' }
  },
  {
    path: 'register-professional',
    component: RegisterProfessionalComponent,
    data: { title: 'Professional Registration - Silent Signal JA' }
  },
  {
    path: 'login-professional',
    component: LoginProfessionalComponent,
    data: { title: 'Professional Login - Silent Signal JA' }
  },
  {
    path: 'register-admin',
    component: RegisterAdminComponent,
    data: { title: 'Admin Registration - Silent Signal JA' }
  },
  {
    path: 'login-admin',
    component: LoginAdminComponent,
    data: { title: 'Admin Login - Silent Signal JA' }
  },
  // PUBLIC RESOURCES - NO AUTH REQUIRED
  {
    path: 'resources',
    component: ResourcesComponent,
    data: { title: 'Mental Health Resources - Silent Signal JA' }
  },

  // ==================== USER PROTECTED ROUTES ====================
  {
    path: 'user-dashboard',
    component: UserDashboardComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'user',
      title: 'Dashboard - Silent Signal JA'
    }
  },
  {
    path: 'mood-tracker',
    component: MoodTrackerComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'user',
      title: 'Mood Tracker - Silent Signal JA'
    }
  },
  {
    path: 'search-professional',
    component: SearchProfessionalComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'user',
      title: 'Find a Counselor - Silent Signal JA'
    }
  },
  {
    path: 'chat-session/:id',
    component: ChatSessionComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'user',
      title: 'Chat Session - Silent Signal JA'
    }
  },
  {
    path: 'community-forum',
    component: ForumsComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'user',
      title: 'Community Forum - Silent Signal JA'
    }
  },

  // ==================== PROFESSIONAL PROTECTED ROUTES ====================
  {
    path: 'professional-dashboard',
    component: ProfessionalDashboardComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'professional',
      title: 'Professional Dashboard - Silent Signal JA'
    }
  },

  // ==================== ADMIN PROTECTED ROUTES ====================
  {
    path: 'admin-dashboard',
    component: AdminDashboardComponent,
    canActivate: [AuthGuard],
    data: {
      role: 'admin',
      title: 'Admin Dashboard - Ministry of Health'
    }
  },

  // ==================== WILDCARD & ERROR ROUTES ====================
  {
    path: '404',
    redirectTo: '',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full'
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    scrollPositionRestoration: 'top',
    anchorScrolling: 'enabled',
    enableTracing: false
  })],
  exports: [RouterModule]
})
export class AppRoutingModule {
}
