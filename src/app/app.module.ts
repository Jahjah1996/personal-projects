import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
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
import { SafePipe } from './safe.pipe';
import { NavBarComponent } from './components/nav-bar/nav-bar.component';

@NgModule({
  declarations: [
    AppComponent,
    LandingPageComponent,
    RegisterUserComponent,
    LoginUserComponent,
    RegisterProfessionalComponent,
    LoginProfessionalComponent,
    UserDashboardComponent,
    MoodTrackerComponent,
    SearchProfessionalComponent,
    ChatSessionComponent,
    ResourcesComponent,
    AdminDashboardComponent,
    LoginAdminComponent,
    RegisterAdminComponent,
    ProfessionalDashboardComponent,
    SafePipe,
    NavBarComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
