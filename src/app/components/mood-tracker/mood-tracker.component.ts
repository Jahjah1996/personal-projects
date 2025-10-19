import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { FirebaseService } from '../../core/firebase.service';

@Component({
  selector: 'app-mood-tracker',
  templateUrl: './mood-tracker.component.html',
  styleUrls: ['./mood-tracker.component.css']
})
export class MoodTrackerComponent implements OnInit {
  moodForm!: FormGroup;
  selectedMood = '';
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  showSupportMessage = false;

  moods = [
    { value: 'Very Happy', label: 'Very Happy', emoji: '😄' },
    { value: 'Happy', label: 'Happy', emoji: '😊' },
    { value: 'Neutral', label: 'Neutral', emoji: '😐' },
    { value: 'Sad', label: 'Sad', emoji: '😔' },
    { value: 'Very Sad', label: 'Very Sad', emoji: '😢' },
    { value: 'Anxious', label: 'Anxious', emoji: '😰' },
    { value: 'Angry', label: 'Angry', emoji: '😠' },
    { value: 'Stressed', label: 'Stressed', emoji: '😩' }
  ];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private firebaseService: FirebaseService
  ) {}

  ngOnInit(): void {
    this.moodForm = this.fb.group({
      intensity: [5],
      note: ['']
    });
  }

  selectMood(mood: string): void {
    this.selectedMood = mood;
  }

  async onSubmit(): Promise<void> {
    if (this.selectedMood) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      try {
        const moodData = {
          mood: this.selectedMood,
          intensity: this.moodForm.get('intensity')?.value,
          note: this.moodForm.get('note')?.value,
          date: new Date(),
          timestamp: Date.now()
        };

        await this.firebaseService.saveMoodEntry(moodData);

        // Check for negative mood patterns
        const recentMoods = await this.firebaseService.getRecentMoods(7);
        const negativeMoods = recentMoods.filter((m: any) =>
          ['Sad', 'Very Sad', 'Anxious', 'Angry'].includes(m.mood)
        );

        if (negativeMoods.length >= 4) {
          this.showSupportMessage = true;
        }

        this.successMessage = 'Mood saved successfully!';

        // Reset form
        this.moodForm.patchValue({ intensity: 5, note: '' });
        this.selectedMood = '';

        setTimeout(() => {
          if (!this.showSupportMessage) {
            this.router.navigate(['/user-dashboard']);
          }
        }, 2000);
      } catch (error: any) {
        console.error('Error saving mood:', error);
        this.errorMessage = error.message || 'Failed to save mood. Please try again.';
      } finally {
        this.isLoading = false;
      }
    }
  }

  connectWithCounselor(): void {
    this.router.navigate(['/search-professional']);
  }

  goBack(): void {
    this.router.navigate(['/user-dashboard']);
  }
}
