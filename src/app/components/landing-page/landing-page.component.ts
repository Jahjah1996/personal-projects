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
  private currentPageContent = '';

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

    // Load voices when they become available
    if (this.synth) {
      this.synth.onvoiceschanged = () => {
        console.log('Voices loaded:', this.synth?.getVoices().length);
      };
    }
  }

  announcePageLoad(): void {
    setTimeout(() => {
      this.speak('Welcome to Silent Signals Jamaica. Mental health support is just a click away. Press V to activate voice assistant.');
    }, 1000);
  }

  toggleVoiceAssistant(): void {
    this.isVoiceAssistantActive = !this.isVoiceAssistantActive;

    if (this.isVoiceAssistantActive) {
      this.speak('Voice assistant activated. You can say: Register, Login, Resources, Crisis Help, or Read to hear the page content.');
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

    // Get available voices and select a more natural one
    const voices = this.synth.getVoices();

    // Prefer Google UK English Female, Samantha, or other natural voices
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
      setTimeout(() => this.readCrisisInfo(), 2000);
    } else if (command.includes('professional')) {
      this.speak('Navigating to professional registration.');
      this.router.navigate(['/register-professional']);
    } else if (command.includes('read')) {
      this.speak('Reading page content.');
      setTimeout(() => this.readPageContent(), 500);
    } else {
      this.speak('Available commands: Register, Login, Resources, Crisis Help, Professional Registration, or Read to hear the page content.');
    }
  }

  readCrisisInfo(): void {
    const info = 'National Suicide Prevention Lifeline: 1-888-429-5273. Available 24 hours, 7 days a week. Free and confidential support. Lifeline Jamaica: 1-888-639-5433. Crisis intervention and emotional support available at any time.';
    this.speak(info);
  }

  readPageContent(): void {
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
