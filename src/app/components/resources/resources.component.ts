import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { FirebaseService } from '../../core/firebase.service';
import { Location } from '@angular/common';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

interface MotivationalQuote {
  text: string;
  author: string;
  category: string;
}

@Component({
  selector: 'app-resources',
  templateUrl: './resources.component.html',
  styleUrls: ['./resources.component.css']
})
export class ResourcesComponent implements OnInit, OnDestroy {
  userRole = '';
  isLoggedIn = false;
  selectedCategory = 'All';
  isBreathing = false;
  breathingPhase = 'Breathe In';
  private breathingInterval: any;

  // Background music
  isMusicPlaying = false;
  currentMusicVolume = 0.3;
  private audioElement: HTMLAudioElement | null = null;

  // Bubble popping game - FIXED
  bubbles: any[] = [];
  gameScore = 0;
  isGameActive = false;
  private bubbleInterval: any;
  private animationFrameId: any;

  currentQuote: MotivationalQuote | null = null;
  motivationalQuotes: MotivationalQuote[] = [
    {
      text: "You are braver than you believe, stronger than you seem, and smarter than you think.",
      author: "A.A. Milne",
      category: "Strength"
    },
    {
      text: "Mental health is not a destination, but a process. It's about how you drive, not where you're going.",
      author: "Noam Shpancer",
      category: "Journey"
    },
    {
      text: "Your present circumstances don't determine where you can go; they merely determine where you start.",
      author: "Nido Qubein",
      category: "Hope"
    },
    {
      text: "Taking care of yourself doesn't mean me first, it means me too.",
      author: "L.R. Knost",
      category: "Self-Care"
    },
    {
      text: "You don't have to be positive all the time. It's perfectly okay to feel sad, angry, annoyed, frustrated, scared and anxious. Having feelings doesn't make you a negative person. It makes you human.",
      author: "Lori Deschene",
      category: "Acceptance"
    },
    {
      text: "Healing takes time, and asking for help is a courageous step.",
      author: "Mariska Hargitay",
      category: "Healing"
    },
    {
      text: "You are not your illness. You have an individual story to tell. You have a name, a history, a personality. Staying yourself is part of the battle.",
      author: "Julian Seifter",
      category: "Identity"
    },
    {
      text: "There is hope, even when your brain tells you there isn't.",
      author: "John Green",
      category: "Hope"
    },
    {
      text: "One small crack does not mean you are broken, it means that you were put to the test and you didn't fall apart.",
      author: "Linda Poindexter",
      category: "Resilience"
    },
    {
      text: "You are allowed to be both a masterpiece and a work in progress simultaneously.",
      author: "Sophia Bush",
      category: "Growth"
    }
  ];

  categories = ['All', 'Videos', 'Games', 'Tools', 'Articles', 'Apps', 'Support Groups', 'Quotes'];

  videoResources: any[] = [];
  articleResources: any[] = [];
  recommendedApps: any[] = [];
  supportGroups: any[] = [];

  constructor(
    private router: Router,
    private authService: AuthService,
    private firebaseService: FirebaseService,
    private firestore: AngularFirestore,
    private location: Location,
    private sanitizer: DomSanitizer
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      const user = this.authService.currentUser;
      this.isLoggedIn = !!user;

      if (this.isLoggedIn) {
        const userData = await this.authService.getUserData();
        this.userRole = userData?.role || '';
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }

    this.initializeResources();
    this.getNewQuote();
    this.initializeBackgroundMusic();
  }

  ngOnDestroy(): void {
    if (this.breathingInterval) clearInterval(this.breathingInterval);
    if (this.bubbleInterval) clearInterval(this.bubbleInterval);
    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement = null;
    }
  }

  initializeResources(): void {
    this.videoResources = [
      {
        title: 'Understanding Mental Health',
        description: 'TED Talk: What makes a good life? Lessons from the longest study on happiness',
        category: 'Mental Health',
        duration: '12:46',
        embedUrl: 'https://www.youtube.com/embed/8KkKuTCFvzI',
        safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl('https://www.youtube.com/embed/8KkKuTCFvzI')
      },
      {
        title: 'Stress Management Techniques',
        description: 'How to make stress your friend | Kelly McGonigal',
        category: 'Stress',
        duration: '14:28',
        embedUrl: 'https://www.youtube.com/embed/RcGyVTAoXEU',
        safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl('https://www.youtube.com/embed/RcGyVTAoXEU')
      },
      {
        title: 'Anxiety Relief Meditation',
        description: '10-Minute Meditation For Anxiety by Goodful',
        category: 'Anxiety',
        duration: '10:07',
        embedUrl: 'https://www.youtube.com/embed/O-6f5wQXSu8',
        safeUrl: this.sanitizer.bypassSecurityTrustResourceUrl('https://www.youtube.com/embed/O-6f5wQXSu8')
      }
    ];

    this.articleResources = [
      {
        icon: '💭',
        title: 'Coping with Stress at Work',
        category: 'Workplace Wellness',
        description: 'Learn techniques to manage stress effectively in the workplace.',
        readTime: 5,
        url: 'https://www.who.int/news-room/questions-and-answers/item/stress-at-the-workplace'
      },
      {
        icon: '🧠',
        title: 'Understanding Depression',
        category: 'Mental Health',
        description: 'Comprehensive guide to recognizing and managing depression.',
        readTime: 8,
        url: 'https://www.nimh.nih.gov/health/topics/depression'
      },
      {
        icon: '💪',
        title: 'Building Resilience',
        category: 'Personal Growth',
        description: 'Strategies to develop emotional strength and bounce back from adversity.',
        readTime: 6,
        url: 'https://www.apa.org/topics/resilience'
      }
    ];

    this.recommendedApps = [
      { icon: '🧘', name: 'Calm', description: 'Meditation and sleep stories.', platform: 'Mobile' },
      { icon: '🌱', name: 'Headspace', description: 'Guided mindfulness.', platform: 'Mobile & Web' },
      { icon: '💙', name: 'Sanvello', description: 'Mood tracking and CBT techniques.', platform: 'Mobile' },
      { icon: '🎯', name: 'Moodpath', description: 'Mental health screening and support.', platform: 'Mobile' }
    ];

    this.supportGroups = [
      {
        name: 'Lifeline Jamaica',
        description: '24/7 crisis intervention and emotional support.',
        location: 'Kingston, Jamaica',
        schedule: 'Available 24/7',
        contact: '1-888-639-5433'
      },
      {
        name: 'Mental Health Jamaica Support Group',
        description: 'Peer support group for mental health awareness.',
        location: 'Various locations across Jamaica',
        schedule: 'Weekly meetings - Contact for details',
        contact: 'contact@mentalhealthja.org'
      },
      {
        name: 'Anxiety and Depression Support',
        description: 'Group sessions for anxiety and depression management.',
        location: 'Kingston & St. Andrew',
        schedule: 'Tuesdays & Thursdays, 6:00 PM',
        contact: '876-555-0123'
      }
    ];
  }

  // Background Music Methods
  initializeBackgroundMusic(): void {
    this.audioElement = new Audio();
    this.audioElement.src = 'https://www.bensound.com/bensound-music/bensound-relaxing.mp3';
    this.audioElement.loop = true;
    this.audioElement.volume = this.currentMusicVolume;
  }

  toggleMusic(): void {
    if (!this.audioElement) return;

    if (this.isMusicPlaying) {
      this.audioElement.pause();
      this.isMusicPlaying = false;
    } else {
      this.audioElement.play().catch(err => {
        console.error('Error playing audio:', err);
      });
      this.isMusicPlaying = true;
    }
  }

  adjustVolume(event: any): void {
    if (this.audioElement) {
      this.currentMusicVolume = event.target.value;
      this.audioElement.volume = this.currentMusicVolume;
    }
  }

  // FIXED Bubble Popping Game Methods
  startBubbleGame(): void {
    this.isGameActive = true;
    this.gameScore = 0;
    this.bubbles = [];

    // Create bubbles periodically
    this.bubbleInterval = setInterval(() => {
      if (this.bubbles.length < 8 && this.isGameActive) {
        this.addBubble();
      }
    }, 2000);

    // Start animation loop
    this.animateBubbles();
  }

  stopBubbleGame(): void {
    this.isGameActive = false;
    if (this.bubbleInterval) {
      clearInterval(this.bubbleInterval);
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.bubbles = [];
  }

  addBubble(): void {
    const bubble = {
      id: Math.random(),
      x: Math.random() * 80 + 10,
      y: 0,
      size: Math.random() * 30 + 50,
      speed: Math.random() * 1.5 + 0.8,
      color: this.getRandomPastelColor()
    };
    this.bubbles.push(bubble);
  }

  animateBubbles(): void {
    if (!this.isGameActive) return;

    // Update bubble positions
    this.bubbles = this.bubbles.filter(bubble => {
      bubble.y += bubble.speed;
      return bubble.y < 110; // Remove bubbles that went off screen
    });

    // Continue animation
    this.animationFrameId = requestAnimationFrame(() => this.animateBubbles());
  }

  popBubble(bubble: any): void {
    const index = this.bubbles.indexOf(bubble);
    if (index > -1) {
      this.bubbles.splice(index, 1);
      this.gameScore += 10;
    }
  }

  getRandomPastelColor(): string {
    const colors = [
      'rgba(147, 197, 253, 0.7)',
      'rgba(167, 243, 208, 0.7)',
      'rgba(252, 211, 77, 0.7)',
      'rgba(251, 146, 60, 0.7)',
      'rgba(196, 181, 253, 0.7)',
      'rgba(249, 168, 212, 0.7)'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  // Breathing Exercise
  toggleBreathing(): void {
    this.isBreathing = !this.isBreathing;
    if (this.isBreathing) {
      let phase = 0;
      const phases = ['Breathe In', 'Hold', 'Breathe Out', 'Hold'];
      this.breathingPhase = phases[0];
      this.breathingInterval = setInterval(() => {
        phase = (phase + 1) % 4;
        this.breathingPhase = phases[phase];
      }, 4000);
    } else {
      clearInterval(this.breathingInterval);
      this.breathingPhase = 'Breathe In';
    }
  }

  // Quotes Methods
  getNewQuote(): void {
    const randomIndex = Math.floor(Math.random() * this.motivationalQuotes.length);
    this.currentQuote = this.motivationalQuotes[randomIndex];
  }

  async saveQuoteToFavorites(): Promise<void> {
    if (!this.currentQuote || !this.isLoggedIn) return;

    try {
      const userId = this.authService.uid;
      await this.firestore.collection('users').doc(userId!).collection('favorite_quotes').add({
        quote: this.currentQuote.text,
        author: this.currentQuote.author,
        category: this.currentQuote.category,
        savedAt: new Date()
      });
      alert('Quote saved! ⭐');
    } catch (error) {
      console.error('Error saving quote:', error);
    }
  }

  shareQuote(): void {
    if (!this.currentQuote) return;
    const text = `"${this.currentQuote.text}" - ${this.currentQuote.author}`;
    if (navigator.share) {
      navigator.share({ title: 'Quote', text });
    } else {
      navigator.clipboard.writeText(text).then(() => alert('Quote copied!'));
    }
  }

  openArticle(article: any): void {
    window.open(article.url, '_blank');
  }

  goBack(): void {
    if (this.userRole === 'user') this.router.navigate(['/user-dashboard']);
    else if (this.userRole === 'professional') this.router.navigate(['/professional-dashboard']);
    else if (this.userRole === 'admin') this.router.navigate(['/admin-dashboard']);
    else this.location.back();
  }
}
