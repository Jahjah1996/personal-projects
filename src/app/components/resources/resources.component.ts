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

interface Testimonial {
  id: number;
  name: string;
  age: number;
  type: 'written' | 'audio' | 'video';
  category: string;
  title: string;
  excerpt: string;
  story: string;
  image: string;
  dateShared: string;
  audioUrl: string | null;
  videoUrl: string | null;
  helpfulCount: number;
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

  // Bubble popping game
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

  categories = ['All', 'Videos', 'Games', 'Tools', 'Articles', 'Apps', 'Support Groups', 'Quotes', 'Stories'];

  videoResources: any[] = [];
  articleResources: any[] = [];
  recommendedApps: any[] = [];
  supportGroups: any[] = [];
  testimonials: Testimonial[] = [];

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

    // Initialize testimonials
    this.testimonials = [
      {
        id: 1,
        name: 'Michael T.',
        age: 28,
        type: 'written',
        category: 'Suicide Survivor',
        title: 'Finding Light in the Darkness',
        excerpt: 'Two years ago, I didn\'t think I\'d see my next birthday. Today, I\'m celebrating life every day.',
        story: 'Two years ago, I was at my lowest point. Depression had consumed me, and I couldn\'t see a way forward. One night, I called the crisis hotline, and that conversation saved my life. The counselor helped me realize that my pain was temporary, but ending my life would be permanent. With therapy, medication, and support from loved ones, I slowly rebuilt my life. Today, I volunteer at the same crisis center that saved me. If you\'re struggling, please reach out. Your story isn\'t over yet.',
        image: '🌅',
        dateShared: 'January 2024',
        audioUrl: null,
        videoUrl: null,
        helpfulCount: 0
      },
      {
        id: 2,
        name: 'Sarah J.',
        age: 35,
        type: 'audio',
        category: 'Loss Survivor',
        title: 'Healing After Loss',
        excerpt: 'Losing my brother to suicide was the hardest thing I\'ve ever faced. Here\'s how I found peace.',
        story: 'When my younger brother took his own life three years ago, my world shattered. The guilt, the "what ifs," and the pain felt unbearable. I blamed myself for not seeing the signs. Through grief counseling and connecting with other loss survivors, I learned that healing doesn\'t mean forgetting. It means honoring his memory while finding the strength to live fully. I now advocate for mental health awareness in his name. If you\'ve lost someone, know that you\'re not alone, and it\'s okay to seek help.',
        image: '💙',
        dateShared: 'March 2024',
        audioUrl: null,
        videoUrl: null,
        helpfulCount: 0
      },
      {
        id: 3,
        name: 'David L.',
        age: 42,
        type: 'video',
        category: 'Recovery Journey',
        title: 'From Hopeless to Hopeful',
        excerpt: 'Mental illness took everything from me. But recovery gave me a second chance at life.',
        story: 'I lost my job, my home, and nearly my family to severe depression and anxiety. At 40 years old, I found myself starting over. But that rock bottom became my foundation. I entered intensive therapy, joined support groups, and slowly learned to manage my mental health. Two years later, I\'m employed, reconnected with my family, and genuinely happy. Recovery isn\'t linear, but it\'s possible. Don\'t give up on yourself.',
        image: '🌟',
        dateShared: 'February 2024',
        audioUrl: null,
        videoUrl: null,
        helpfulCount: 0
      },
      {
        id: 4,
        name: 'Lisa M.',
        age: 23,
        type: 'written',
        category: 'Youth Perspective',
        title: 'It Gets Better',
        excerpt: 'As a young adult struggling with mental health, I want you to know: it really does get better.',
        story: 'Throughout high school and my first years of university, I struggled with suicidal thoughts. The pressure, the loneliness, and the feeling that I didn\'t fit in anywhere was overwhelming. I started seeing a therapist specializing in young adults, and it changed everything. I learned coping strategies, found my community, and discovered my passion for helping others. To any young person reading this: your teenage years and early twenties can be incredibly hard, but they don\'t define your entire life. Reach out. Talk to someone. You matter.',
        image: '🦋',
        dateShared: 'April 2024',
        audioUrl: null,
        videoUrl: null,
        helpfulCount: 0
      },
      {
        id: 5,
        name: 'Robert K.',
        age: 55,
        type: 'written',
        category: 'Long-term Recovery',
        title: 'Thirty Years of Choosing Life',
        excerpt: 'I\'ve been managing my mental health for three decades. Here\'s what I\'ve learned.',
        story: 'At 25, I attempted to take my own life. That moment led me to begin a journey of recovery that has now spanned 30 years. I\'ve had setbacks, relapses, and dark days. But I\'ve also experienced joy, love, and fulfillment I never thought possible. Mental health management is a lifelong commitment, but it\'s worth it. I\'ve raised a family, built a career, and found meaning in helping others. If you\'re just starting your recovery journey, know that long, beautiful life is possible.',
        image: '🌳',
        dateShared: 'May 2024',
        audioUrl: null,
        videoUrl: null,
        helpfulCount: 0
      },
      {
        id: 6,
        name: 'Jennifer P.',
        age: 31,
        type: 'written',
        category: 'Parent\'s Perspective',
        title: 'Fighting for My Children',
        excerpt: 'As a single mother battling depression, my children became my reason to keep fighting.',
        story: 'Postpartum depression spiraled into chronic depression, and I found myself unable to care for my two children. The shame and guilt were crushing. But looking into my children\'s eyes, I knew I had to fight. I entered treatment, built a support network, and learned to ask for help. It wasn\'t easy, but today I\'m the mother I always wanted to be. If you\'re a parent struggling, please know: seeking help isn\'t weakness. It\'s the bravest thing you can do for yourself and your children.',
        image: '👨‍👩‍👧‍👦',
        dateShared: 'March 2024',
        audioUrl: null,
        videoUrl: null,
        helpfulCount: 0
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

  // Bubble Popping Game Methods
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

  // Testimonials Methods
  markTestimonialHelpful(testimonial: Testimonial): void {
    testimonial.helpfulCount = (testimonial.helpfulCount || 0) + 1;
    
    // In production, save to Firebase
    if (this.isLoggedIn) {
      const userId = this.authService.uid;
      this.firestore
        .collection('testimonial_helpful')
        .add({
          testimonialId: testimonial.id,
          userId: userId,
          timestamp: new Date()
        })
        .then(() => {
          console.log(`Testimonial ${testimonial.id} marked helpful`);
        })
        .catch(error => {
          console.error('Error marking testimonial helpful:', error);
        });
    }
  }

  shareTestimonial(testimonial: Testimonial): void {
    const text = `"${testimonial.title}" by ${testimonial.name}\n\n${testimonial.excerpt}\n\nRead more stories of hope at Silent Signals JA`;
    
    if (navigator.share) {
      navigator.share({
        title: testimonial.title,
        text: text
      }).catch(() => {
        // Fallback to clipboard
        this.copyToClipboard(text);
      });
    } else {
      this.copyToClipboard(text);
    }
  }

  private copyToClipboard(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      alert('Story link copied to clipboard! 📋');
    }).catch(err => {
      console.error('Error copying to clipboard:', err);
    });
  }

  goBack(): void {
    if (this.userRole === 'user') {
      this.router.navigate(['/user-dashboard']);
    } else if (this.userRole === 'professional') {
      this.router.navigate(['/professional-dashboard']);
    } else if (this.userRole === 'admin') {
      this.router.navigate(['/admin-dashboard']);
    } else {
      this.location.back();
    }
  }
}