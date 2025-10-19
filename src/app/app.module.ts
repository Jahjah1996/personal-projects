import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

// Firebase Imports (compat version)
import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireAuthModule } from '@angular/fire/compat/auth';
import { AngularFirestoreModule } from '@angular/fire/compat/firestore';
import { AngularFireDatabaseModule } from '@angular/fire/compat/database';
import { AngularFireStorageModule } from '@angular/fire/compat/storage';

// Routing
import { AppRoutingModule } from './app-routing.module';

// Components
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
import { ForumsComponent } from './components/forums/forums.component';

// Pipes
import { SafePipe } from './safe.pipe';

// Services & Guards
import { environment } from '../environments/environment.prod';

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
    ForumsComponent,  // <-- ADD THIS LINE
    SafePipe,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    HttpClientModule,
    // Initialize Firebase with environment config
    AngularFireModule.initializeApp(environment.firebase),
    AngularFireAuthModule,
    AngularFirestoreModule,
    AngularFireDatabaseModule,
    AngularFireStorageModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
