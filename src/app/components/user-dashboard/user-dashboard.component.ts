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
  gratitudeEntries: any[] = [];
  latestMood: any = null;
  isLoading = true;
  showGratitudeModal = false;
gratitudeNote: any;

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

      // Load gratitude entries
      await this.loadGratitudeEntries();
    } catch (error) {
      console.error('Dashboard: Error loading data:', error);
    } finally {
      this.isLoading = false;
    }
  }

  async loadGratitudeEntries(): Promise<void> {
    try {
      const userId = this.authService.uid;
      if (!userId) {
        console.log('No user logged in for gratitude entries');
        return;
      }

      const snapshot = await this.firestore
        .collection('users')
        .doc(userId)
        .collection('gratitude_journal', ref => ref.orderBy('timestamp', 'desc').limit(10))
        .get()
        .toPromise();

      this.gratitudeEntries = snapshot?.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      })) || [];

      console.log('Dashboard: Loaded gratitude entries:', this.gratitudeEntries.length);
    } catch (error) {
      console.error('Error loading gratitude entries:', error);
      this.gratitudeEntries = [];
    }
  }

  async deleteGratitudeEntry(entryId: string): Promise<void> {
    if (confirm('Are you sure you want to delete this entry?')) {
      try {
        const userId = this.authService.uid;
        if (!userId) return;

        await this.firestore
          .collection('users')
          .doc(userId)
          .collection('gratitude_journal')
          .doc(entryId)
          .delete();

        console.log('Entry deleted');
        await this.loadGratitudeEntries();
      } catch (error) {
        console.error('Error deleting entry:', error);
        alert('Failed to delete entry');
      }
    }
  }

  toggleGratitudeModal(): void {
    this.showGratitudeModal = !this.showGratitudeModal;
  }

  getMoodEmoji(mood: string): string {
    const emojiMap: any = {
      'Very Happy': '😄',
      'Happy': '😊',
      'Neutral': '😐',
      'Sad': '😔',
      'Very Sad': '😢',
      'Anxious': '😰',
      'Angry': '😠'
    };
    return emojiMap[mood] || '😐';
  }

  navigateToMoodTracker(): void {
    console.log('Dashboard: Navigating to mood tracker');
    this.router.navigate(['/mood-tracker']);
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
