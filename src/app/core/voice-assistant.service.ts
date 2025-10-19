import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class VoiceAssistantService {
  private isActiveSubject = new BehaviorSubject<boolean>(false);
  public isActive$ = this.isActiveSubject.asObservable();

  private synth: SpeechSynthesis | null = null;
  private recognition: any = null;
  private currentRoute = '';

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      this.synth = window.speechSynthesis;

      // Load voices when available
      if (this.synth) {
        this.synth.onvoiceschanged = () => {
          console.log('Voices loaded:', this.synth?.getVoices().length);
        };
      }
    }

    // Initialize speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';

      this.recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        console.log('Voice command:', transcript);
        this.handleVoiceCommand(transcript);
      };

      this.recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          this.speak('Sorry, I did not understand. Please try again.');
        }
      };

      this.recognition.onend = () => {
        if (this.isActiveSubject.value) {
          setTimeout(() => {
            try {
              this.recognition.start();
            } catch (error) {
              console.error('Error restarting recognition:', error);
            }
          }, 1000);
        }
      };
    }

    // Track route changes
    this.router.events.subscribe(() => {
      this.currentRoute = this.router.url;
    });
  }

  toggle(): void {
    const newState = !this.isActiveSubject.value;
    this.isActiveSubject.next(newState);

    if (newState) {
      this.speak('Voice assistant activated.');
      this.startListening();
    } else {
      this.speak('Voice assistant deactivated.');
      this.stopListening();
    }
  }

  turnOff(): void {
    if (this.isActiveSubject.value) {
      this.isActiveSubject.next(false);
      this.stopListening();
      if (this.synth) {
        this.synth.cancel();
      }
    }
  }

  speak(text: string): void {
    if (!this.synth) return;

    // Cancel any ongoing speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    // Get available voices and select a more natural one
    const voices = this.synth.getVoices();

    // Prefer natural-sounding voices
    const preferredVoice = voices.find(voice =>
      voice.name.includes('Google UK English Female') ||
      voice.name.includes('Samantha') ||
      voice.name.includes('Microsoft Zira') ||
      voice.name.includes('Female') ||
      voice.name.includes('Natural')
    );

    if (preferredVoice) {
      utterance.voice = preferredVoice;
      console.log('Using voice:', preferredVoice.name);
    }

    // Adjusted for more natural speech
    utterance.rate = 0.95;
    utterance.pitch = 1.1;
    utterance.volume = 1;
    utterance.lang = 'en-US';

    this.synth.speak(utterance);
  }

  private startListening(): void {
    if (!this.recognition) {
      this.speak('Voice recognition is not supported in this browser.');
      return;
    }

    try {
      this.recognition.start();
    } catch (error) {
      console.error('Error starting recognition:', error);
    }
  }

  private stopListening(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (error) {
        console.error('Error stopping recognition:', error);
      }
    }
  }

  private async handleVoiceCommand(command: string): Promise<void> {
    // Check if user is logged in
    const isLoggedIn = !!this.authService.currentUser;

    // Public routes - no auth required
    if (command.includes('user register') || command.includes('sign up')) {
      this.speak('Navigating to user registration.');
      this.router.navigate(['/register-user']);
      return;
    }


    if (command.includes('user login') || command.includes('sign in')) {
      this.speak('Navigating to login page.');
      this.router.navigate(['/login-user']);
      return;
    }

    if (command.includes('home')) {
      this.speak('Navigating to home page.');
      this.router.navigate(['/']);
      return;
    }

    if (command.includes('crisis') || command.includes('emergency')) {
      this.speak('For immediate crisis support, call 888-429-5273.');
      setTimeout(() => this.readCrisisInfo(), 2000);
      return;
    }

    if (command.includes('professional registration') || command.includes('professional sign up')) {
      this.speak('Navigating to professional registration.');
      this.router.navigate(['/register-professional']);
      return;
    }

 if (command.includes('professional login') || command.includes('professional sign in'))  {
      this.speak('Navigating to professional login.');
      this.router.navigate(['/login-professional']);
      return;
    }

    if (command.includes('read')) {
      this.speak('Reading page content.');
      setTimeout(() => this.readPageContent(), 500);
      return;
    }

    if (command.includes('pause') || command.includes('quiet') || command.includes('pause')) {
      this.speak('Pausing voice assistant.');
      setTimeout(() => this.turnOff(), 1000);
      return;
    }

    // Protected routes - auth required
    if (command.includes('dashboard')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access the dashboard. Say login to go to the login page.');
        return;
      }
      this.speak('Navigating to dashboard.');
      await this.navigateToDashboard();
      return;
    }

    if (command.includes('resource') || command.includes('help')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access resources. Say login to go to the login page.');
        return;
      }
      this.speak('Navigating to mental health resources.');
      this.router.navigate(['/resources']);
      return;
    }

    if (command.includes('community') || command.includes('forum')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access the community forum. Say login to go to the login page.');
        return;
      }
      this.speak('Navigating to community forum.');
      this.router.navigate(['/community-forum']);
      return;
    }

    if (command.includes('search') || command.includes('find counselor') || command.includes('find professional')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to find a counselor. Say login to go to the login page.');
        return;
      }
      this.speak('Navigating to find a counselor.');
      this.router.navigate(['/search-professional']);
      return;
    }

    if (command.includes('mood') || command.includes('tracker')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access the mood tracker. Say login to go to the login page.');
        return;
      }
      this.speak('Navigating to mood tracker.');
      this.router.navigate(['/mood-tracker']);
      return;
    }

    // Default response
   this.speak('Available commands: Register, Login, Dashboard, Resources, Crisis Help, Community, Find Counselor, Mood Tracker, Home, Read to hear the page content, or Stop to turn off voice assistant.');
  }

  private async navigateToDashboard(): Promise<void> {
    try {
      const userData = await this.authService.getUserData();

      if (!userData) {
        this.speak('Unable to determine your account type. Please log in again.');
        this.router.navigate(['/login-user']);
        return;
      }

      // Navigate based on user role
      if (userData.role === 'professional') {
        this.router.navigate(['/professional-dashboard']);
      } else if (userData.role === 'admin') {
        this.router.navigate(['/admin-dashboard']);
      } else {
        this.router.navigate(['/user-dashboard']);
      }
    } catch (error) {
      console.error('Error navigating to dashboard:', error);
      this.speak('Unable to access dashboard. Please log in again.');
      this.router.navigate(['/login-user']);
    }
  }

  private readCrisisInfo(): void {
    const info = 'National Suicide Prevention Lifeline: 1-888-429-5273. Available 24 hours, 7 days a week. Free and confidential support. Lifeline Jamaica: 1-888-639-5433. Crisis intervention and emotional support available at any time.';
    this.speak(info);
  }

  private readPageContent(): void {
    // Get main text content from the page
    const mainContent = document.querySelector('main');

    if (!mainContent) {
      this.speak('Unable to read page content.');
      return;
    }

    // Extract readable text from headings and paragraphs
    const headings = Array.from(mainContent.querySelectorAll('h1, h2, h3'));
    const paragraphs = Array.from(mainContent.querySelectorAll('p'));

    let contentToRead = '';

    // Read main heading
    if (headings.length > 0) {
      const mainHeading = (headings[0] as HTMLElement).innerText;
      contentToRead += mainHeading + '. ';
    }

    // Read first few paragraphs
    paragraphs.slice(0, 3).forEach(p => {
      const text = (p as HTMLElement).innerText.trim();
      if (text && text.length > 10 && !text.includes('©')) {
        contentToRead += text + '. ';
      }
    });

    // Limit length for better user experience
    if (contentToRead.length > 600) {
      contentToRead = contentToRead.substring(0, 600) + '... To hear more, say read again.';
    }

    if (contentToRead.trim()) {
      this.speak(contentToRead);
    } else {
      this.speak('No content available to read on this page.');
    }
  }

  announcePageLoad(): void {
    const route = this.router.url;
    let announcement = '';

    if (route === '/' || route === '') {
      announcement = 'Welcome to Silent Signals Jamaica. Mental health support is just a click away. Press V to activate voice assistant.';
    } else if (route.includes('dashboard')) {
      announcement = 'Dashboard page loaded. Press V to activate voice assistant for navigation help.';
    } else if (route.includes('mood-tracker')) {
      announcement = 'Mood tracker page loaded. Track how you are feeling today.';
    } else if (route.includes('resources')) {
      announcement = 'Mental health resources page loaded. Explore helpful tools and information.';
    } else if (route.includes('community')) {
      announcement = 'Community forum page loaded. Connect with others who understand.';
    } else {
      announcement = 'Page loaded. Press V to activate voice assistant.';
    }

    this.speak(announcement);
  }
}
