import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { FirebaseService } from '../../core/firebase.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {
  userData: any = null;
  moodHistory: any[] = [];
  latestMood: any = null;
  isLoading = true;

  constructor(
    private router: Router,
    private authService: AuthService,
    private firebaseService: FirebaseService,
    private firestore: AngularFirestore
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      console.log('Dashboard: Loading user data...');
      this.userData = await this.authService.getUserData();

      if (!this.userData) {
        console.error('Dashboard: No user data found');
        this.router.navigate(['/login-user']);
        return;
      }

      console.log('Dashboard: User data loaded:', this.userData.fullName);

      // Load mood history
      console.log('Dashboard: Loading mood history...');
      this.moodHistory = await this.firebaseService.getRecentMoods(10);

      if (this.moodHistory.length > 0) {
        this.latestMood = this.moodHistory[0];
        console.log('Dashboard: Latest mood:', this.latestMood.mood);
      } else {
        console.log('Dashboard: No mood entries found');
      }
    } catch (error) {
      console.error('Dashboard: Error loading data:', error);
    } finally {
      this.isLoading = false;
    }
  }

  getMoodEmoji(mood: string): string {
    const emojiMap: any = {
      'Very Happy': '😄',
      'Happy': '😊',
      'Neutral': '😐',
      'Sad': '😔',
      'Very Sad': '😢',
      'Anxious': '😰',
      'Angry': '😠',
      'Stressed': '😩'
    };
    return emojiMap[mood] || '😐';
  }

  navigateToMoodTracker(): void {
    console.log('Dashboard: Navigating to mood tracker');
    this.router.navigate(['/mood-tracker']);
  }

  navigateToCommunity(): void {
    console.log('Dashboard: Navigating to community forum');
    this.router.navigate(['/community-forum']);
  }

  navigateToSearchProfessional(): void {
    console.log('Dashboard: Navigating to search professional');
    this.router.navigate(['/search-professional']);
  }

  navigateToResources(): void {
    console.log('Dashboard: Navigating to resources');
    this.router.navigate(['/resources']);
  }

  async logout(): Promise<void> {
    try {
      console.log('Dashboard: Logging out...');
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Dashboard: Logout error:', error);
    }
  }
}
