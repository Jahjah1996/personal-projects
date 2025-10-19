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

  // NEW: Track current form input being dictated to
  private activeInputElement: HTMLInputElement | HTMLTextAreaElement | null = null;
  private isDictationMode = false;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    // Initialize speech synthesis
    if ('speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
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

        // NEW: Handle dictation mode differently
        if (this.isDictationMode && this.activeInputElement) {
          this.handleDictation(transcript);
        } else {
          this.handleVoiceCommand(transcript);
        }
      };

      this.recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          this.speak('Sorry, I did not understand. Please try again.');
        }
      };

      this.recognition.onend = () => {
        if (this.isActiveSubject.value && !this.isDictationMode) {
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

  // NEW: Start dictation for a specific input field
  startDictationForInput(inputElement: HTMLInputElement | HTMLTextAreaElement, fieldLabel: string): void {
    this.activeInputElement = inputElement;
    this.isDictationMode = true;

    // Stop normal recognition if running
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (error) {
        console.log('Recognition already stopped');
      }
    }

    this.speak(`Listening for ${fieldLabel}. Speak now.`);

    setTimeout(() => {
      if (this.recognition) {
        try {
          this.recognition.start();
        } catch (error) {
          console.error('Error starting dictation:', error);
        }
      }
    }, 1500);
  }

  // NEW: Handle dictation input
  private handleDictation(transcript: string): void {
    if (!this.activeInputElement) return;

    // Clean up the transcript
    let processedText = transcript.trim();

    // Handle special commands during dictation
    if (processedText.includes('delete') || processedText.includes('clear')) {
      this.activeInputElement.value = '';
      this.speak('Cleared');
      this.stopDictation();
      return;
    }

    if (processedText.includes('done') || processedText.includes('finish')) {
      this.speak('Done');
      this.stopDictation();
      return;
    }

    // Convert common speech patterns to proper text
    processedText = this.convertSpeechToText(processedText);

    // Set the input value
    this.activeInputElement.value = processedText;

    // Trigger input event for Angular forms
    const event = new Event('input', { bubbles: true });
    this.activeInputElement.dispatchEvent(event);

    this.speak('Got it. Say done when finished, or continue speaking to replace.');

    // Keep listening for more input
    setTimeout(() => {
      if (this.isDictationMode && this.recognition) {
        try {
          this.recognition.start();
        } catch (error) {
          console.error('Error restarting dictation:', error);
        }
      }
    }, 2000);
  }

  // NEW: Convert speech patterns to proper text format
  private convertSpeechToText(text: string): string {
    let result = text;

    // Email formatting
    result = result.replace(/\sat\s/gi, '@');
    result = result.replace(/\sdot\s/gi, '.');
    result = result.replace(/\shyphen\s/gi, '-');
    result = result.replace(/\sunderscore\s/gi, '_');

    // Phone number formatting
    result = result.replace(/\sdash\s/gi, '-');

    // Capitalize first letter of sentences
    result = result.charAt(0).toUpperCase() + result.slice(1);

    // Remove spaces around @ and dots for emails
    result = result.replace(/\s*@\s*/g, '@');
    result = result.replace(/(\w)\s*\.\s*(\w)/g, '$1.$2');

    return result;
  }

  // NEW: Stop dictation mode
  stopDictation(): void {
    this.isDictationMode = false;
    this.activeInputElement = null;

    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch (error) {
        console.log('Recognition already stopped');
      }
    }

    // Resume normal voice assistant if still active
    if (this.isActiveSubject.value) {
      setTimeout(() => this.startListening(), 1000);
    }
  }

  // NEW: Read form field labels
  readFormFields(): void {
    const inputs = document.querySelectorAll('input, textarea, select');
    const labels: string[] = [];

    inputs.forEach(input => {
      const label = this.getInputLabel(input as HTMLInputElement);
      if (label) {
        labels.push(label);
      }
    });

    if (labels.length > 0) {
      const message = `This form has the following fields: ${labels.join(', ')}. Say "fill" followed by the field name to dictate text into it.`;
      this.speak(message);
    } else {
      this.speak('No form fields found on this page.');
    }
  }

  // NEW: Get label for an input element
  private getInputLabel(input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): string {
    // Try to find associated label
    const id = input.id;
    if (id) {
      const label = document.querySelector(`label[for="${id}"]`);
      if (label) {
        return label.textContent?.trim().replace('*', '').replace(':', '').toLowerCase() || '';
      }
    }

    // Try aria-label
    const ariaLabel = input.getAttribute('aria-label');
    if (ariaLabel) {
      return ariaLabel.toLowerCase();
    }

    // Try placeholder
    const placeholder = input.getAttribute('placeholder');
    if (placeholder) {
      return placeholder.toLowerCase();
    }

    // Try name attribute
    const name = input.getAttribute('name');
    if (name) {
      return name.replace(/([A-Z])/g, ' $1').trim().toLowerCase();
    }

    return '';
  }

  toggle(): void {
    const newState = !this.isActiveSubject.value;
    this.isActiveSubject.next(newState);

    if (newState) {
      this.speak('Voice assistant activated. Say "help" for available commands, or "read form" to hear form fields.');
      this.startListening();
    } else {
      this.speak('Voice assistant deactivated.');
      this.stopListening();
      this.stopDictation();
    }
  }

  turnOff(): void {
    if (this.isActiveSubject.value) {
      this.isActiveSubject.next(false);
      this.stopListening();
      this.stopDictation();
      if (this.synth) {
        this.synth.cancel();
      }
    }
  }

  speak(text: string): void {
    if (!this.synth) return;
    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = this.synth.getVoices();
    const preferredVoice = voices.find(voice =>
      voice.name.includes('Google UK English Female') ||
      voice.name.includes('Samantha') ||
      voice.name.includes('Female')
    );

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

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
    const isLoggedIn = !!this.authService.currentUser;

    // NEW: Handle form filling commands
    if (command.includes('fill') || command.includes('dictate')) {
      const fieldName = command.replace(/fill|dictate/gi, '').trim();
      this.handleFillCommand(fieldName);
      return;
    }

    if (command.includes('read form') || command.includes('list fields')) {
      this.readFormFields();
      return;
    }

    if (command.includes('help')) {
      this.speak('Available commands: Register, Login, Dashboard, Resources, Crisis Help, Community, Find Counselor, Mood Tracker, Read Form to hear form fields, Fill followed by field name to dictate text, Home, or Stop to turn off voice assistant.');
      return;
    }

    // Original commands...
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

    if (command.includes('professional registration') || command.includes('professional sign in')) {
      this.speak('Navigating to professional registration.');
      this.router.navigate(['/register-professional']);
      return;
    }

    if (command.includes('professional login') || command.includes('professional sign in')) {
      this.speak('Navigating to professional login.');
      this.router.navigate(['/login-professional']);
      return;
    }

    if (command.includes('read')) {
      this.speak('Reading page content.');
      setTimeout(() => this.readPageContent(), 500);
      return;
    }

    if (command.includes('pause') || command.includes('quiet') || command.includes('stop')) {
      this.speak('Pausing voice assistant.');
      setTimeout(() => this.turnOff(), 1000);
      return;
    }

    // Protected routes
    if (command.includes('dashboard')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access the dashboard.');
        return;
      }
      this.speak('Navigating to dashboard.');
      await this.navigateToDashboard();
      return;
    }

    if (command.includes('resource') || command.includes('help')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access resources.');
        return;
      }
      this.speak('Navigating to mental health resources.');
      this.router.navigate(['/resources']);
      return;
    }

    if (command.includes('community') || command.includes('forum')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access the community forum.');
        return;
      }
      this.speak('Navigating to community forum.');
      this.router.navigate(['/community-forum']);
      return;
    }

    if (command.includes('search') || command.includes('find counselor')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to find a counselor.');
        return;
      }
      this.speak('Navigating to find a counselor.');
      this.router.navigate(['/search-professional']);
      return;
    }

    if (command.includes('mood') || command.includes('tracker')) {
      if (!isLoggedIn) {
        this.speak('You need to log in first to access the mood tracker.');
        return;
      }
      this.speak('Navigating to mood tracker.');
      this.router.navigate(['/mood-tracker']);
      return;
    }

    this.speak('Command not recognized. Say help for available commands.');
  }

  // NEW: Handle fill field command
  private handleFillCommand(fieldName: string): void {
    const inputs = document.querySelectorAll('input, textarea');
    let targetInput: HTMLInputElement | HTMLTextAreaElement | null = null;

    // Find matching input
    inputs.forEach(input => {
      const label = this.getInputLabel(input as HTMLInputElement);
      if (label.includes(fieldName) || fieldName.includes(label)) {
        targetInput = input as HTMLInputElement | HTMLTextAreaElement;
      }
    });

    if (targetInput) {
      const label = this.getInputLabel(targetInput);
      this.startDictationForInput(targetInput, label || 'field');
    } else {
      this.speak(`Could not find field matching ${fieldName}. Say "read form" to hear available fields.`);
    }
  }

  private async navigateToDashboard(): Promise<void> {
    try {
      const userData = await this.authService.getUserData();
      if (!userData) {
        this.speak('Unable to determine your account type.');
        this.router.navigate(['/login-user']);
        return;
      }

      if (userData.role === 'professional') {
        this.router.navigate(['/professional-dashboard']);
      } else if (userData.role === 'admin') {
        this.router.navigate(['/admin-dashboard']);
      } else {
        this.router.navigate(['/user-dashboard']);
      }
    } catch (error) {
      this.speak('Unable to access dashboard.');
      this.router.navigate(['/login-user']);
    }
  }

  private readCrisisInfo(): void {
    const info = 'National Suicide Prevention Lifeline: 1-888-429-5273. Available 24 hours, 7 days a week.';
    this.speak(info);
  }

  private readPageContent(): void {
    const mainContent = document.querySelector('main');
    if (!mainContent) {
      this.speak('Unable to read page content.');
      return;
    }

    const headings = Array.from(mainContent.querySelectorAll('h1, h2, h3'));
    const paragraphs = Array.from(mainContent.querySelectorAll('p'));

    let contentToRead = '';

    if (headings.length > 0) {
      const mainHeading = (headings[0] as HTMLElement).innerText;
      contentToRead += mainHeading + '. ';
    }

    paragraphs.slice(0, 3).forEach(p => {
      const text = (p as HTMLElement).innerText.trim();
      if (text && text.length > 10) {
        contentToRead += text + '. ';
      }
    });

    if (contentToRead.length > 600) {
      contentToRead = contentToRead.substring(0, 600) + '...';
    }

    if (contentToRead.trim()) {
      this.speak(contentToRead);
    } else {
      this.speak('No content available to read.');
    }
  }

  announcePageLoad(): void {
    const route = this.router.url;
    let announcement = '';

    if (route === '/' || route === '') {
      announcement = 'Welcome to Silent Signals Jamaica. Press V to activate voice assistant.';
    } else if (route.includes('login')) {
      announcement = 'Login page loaded. Say "read form" to hear form fields, or "fill" followed by a field name to dictate text.';
    } else if (route.includes('register')) {
      announcement = 'Registration page loaded. Say "read form" to hear form fields, or "fill" followed by a field name to dictate text.';
    } else if (route.includes('dashboard')) {
      announcement = 'Dashboard page loaded. Press V to activate voice assistant.';
    } else {
      announcement = 'Page loaded. Press V to activate voice assistant.';
    }

    this.speak(announcement);
  }
}
