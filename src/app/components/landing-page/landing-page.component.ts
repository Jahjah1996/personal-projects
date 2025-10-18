import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing-page.component.html',
  styleUrls: ['./landing-page.component.css']
})
export class LandingPageComponent implements OnInit {
  isLoggedIn = false;
  userName = '';
  isVoiceAssistantActive = false;
  private synth: SpeechSynthesis | null = null;
  private recognition: any = null;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }

    // Initialize speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = false;
      this.recognition.lang = 'en-US';
    }
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(async user => {
      this.isLoggedIn = !!user;
      if (user) {
        try {
          const userData = await this.authService.getUserData();
          this.userName = userData?.fullName || 'User';
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      }
    });

    // Announce page load for screen readers
    this.announcePageLoad();
  }

  announcePageLoad(): void {
    setTimeout(() => {
      this.speak('Welcome to Silent Signals Jamaica. Mental health support is just a click away. Press V to activate voice assistant.');
    }, 1000);
  }

  toggleVoiceAssistant(): void {
    this.isVoiceAssistantActive = !this.isVoiceAssistantActive;

    if (this.isVoiceAssistantActive) {
      this.speak('Voice assistant activated. You can say: Register, Login, Resources, or Crisis Help.');
      this.startListening();
    } else {
      this.speak('Voice assistant deactivated.');
      this.stopListening();
    }
  }

  speak(text: string): void {
    if (!this.synth) return;

    // Cancel any ongoing speech
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    this.synth.speak(utterance);
  }

  startListening(): void {
    if (!this.recognition) {
      this.speak('Voice recognition is not supported in this browser.');
      return;
    }

    this.recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      console.log('Voice command:', transcript);
      this.handleVoiceCommand(transcript);
    };

    this.recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      this.speak('Sorry, I did not understand. Please try again.');
    };

    this.recognition.onend = () => {
      if (this.isVoiceAssistantActive) {
        setTimeout(() => this.recognition.start(), 1000);
      }
    };

    this.recognition.start();
  }

  stopListening(): void {
    if (this.recognition) {
      this.recognition.stop();
    }
  }

  handleVoiceCommand(command: string): void {
    if (command.includes('register') || command.includes('sign up')) {
      this.speak('Navigating to user registration.');
      this.router.navigate(['/register-user']);
    } else if (command.includes('login') || command.includes('sign in')) {
      this.speak('Navigating to login page.');
      this.router.navigate(['/login-user']);
    } else if (command.includes('resource') || command.includes('help')) {
      this.speak('Navigating to mental health resources.');
      this.router.navigate(['/resources']);
    } else if (command.includes('crisis') || command.includes('emergency')) {
      this.speak('For immediate crisis support, call 888-429-5273. Would you like me to read the crisis information?');
      this.readCrisisInfo();
    } else if (command.includes('professional')) {
      this.speak('Navigating to professional registration.');
      this.router.navigate(['/register-professional']);
    } else {
      this.speak('Available commands: Register, Login, Resources, Crisis Help, or Professional Registration.');
    }
  }

  readCrisisInfo(): void {
    const info = 'National Suicide Prevention Lifeline: 1-888-429-5273. Available 24 hours, 7 days a week. Free and confidential support.';
    this.speak(info);
  }

  navigateToUserRegister(): void {
    this.router.navigate(['/register-user']);
  }

  navigateToProfessionalRegister(): void {
    this.router.navigate(['/register-professional']);
  }

  navigateToLogin(): void {
    this.router.navigate(['/login-user']);
  }

  navigateToResources(): void {
    this.router.navigate(['/resources']);
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  // Keyboard shortcut for voice assistant
  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'v' || event.key === 'V') {
      this.toggleVoiceAssistant();
    }
  }
}
