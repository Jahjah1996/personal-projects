import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Subscription } from 'rxjs';

interface ForumPost {
  id?: string;
  content: string;
  anonymousName: string;
  timestamp: Date;
  likes: number;
  likedBy: string[];
  replies: ForumReply[];
  category: string;
  supportGiven: number;
}

interface ForumReply {
  id?: string;
  content: string;
  anonymousName: string;
  timestamp: Date;
  likes: number;
}

@Component({
  selector: 'app-community-forum',
  templateUrl: './forums.component.html',
  styleUrls: ['./forums.component.css']
})
export class CommunityForumComponent implements OnInit, OnDestroy {
  postForm!: FormGroup;
  replyForm!: FormGroup;
  posts: ForumPost[] = [];
  filteredPosts: ForumPost[] = [];
  selectedCategory = 'All';
  isLoading = true;
  showPostModal = false;
  selectedPost: ForumPost | null = null;
  userAnonymousName = '';
  currentUserId = '';

  private postsSubscription?: Subscription;

  categories = [
    'All',
    'Just Venting',
    'Seeking Advice',
    'Celebrating Wins',
    'Tough Days',
    'Coping Strategies',
    'Support Needed'
  ];

  anonymousNames = [
    'Peaceful Warrior', 'Brave Soul', 'Hope Seeker', 'Quiet Strength',
    'Rising Star', 'Gentle Heart', 'Strong Spirit', 'Kind Fighter',
    'Healing Journey', 'Resilient One', 'Bright Light', 'Calm Mind',
    'Courageous Heart', 'Steady Path', 'Growing Tree', 'Ocean Wave'
  ];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private firestore: AngularFirestore
  ) {}

  async ngOnInit(): Promise<void> {
    this.currentUserId = this.authService.uid || '';
    this.userAnonymousName = this.getOrCreateAnonymousName();

    this.postForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(10)]],
      category: ['Just Venting', Validators.required]
    });

    this.replyForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(5)]]
    });

    await this.loadPosts();
  }

  ngOnDestroy(): void {
    this.postsSubscription?.unsubscribe();
  }

  getOrCreateAnonymousName(): string {
    const stored = localStorage.getItem(`anonymous_name_${this.currentUserId}`);
    if (stored) return stored;

    const randomName = this.anonymousNames[
      Math.floor(Math.random() * this.anonymousNames.length)
    ];
    const uniqueName = `${randomName} ${Math.floor(Math.random() * 100)}`;
    localStorage.setItem(`anonymous_name_${this.currentUserId}`, uniqueName);
    return uniqueName;
  }

  async loadPosts(): Promise<void> {
    this.isLoading = true;
    try {
      this.postsSubscription = this.firestore
        .collection<ForumPost>('community_posts', ref =>
          ref.orderBy('timestamp', 'desc').limit(50)
        )
        .valueChanges({ idField: 'id' })
        .subscribe(posts => {
          this.posts = posts;
          this.filterPosts();
          this.isLoading = false;
        });
    } catch (error) {
      console.error('Error loading posts:', error);
      this.isLoading = false;
    }
  }

  filterPosts(): void {
    if (this.selectedCategory === 'All') {
      this.filteredPosts = [...this.posts];
    } else {
      this.filteredPosts = this.posts.filter(
        post => post.category === this.selectedCategory
      );
    }
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
    this.filterPosts();
  }

  togglePostModal(): void {
    this.showPostModal = !this.showPostModal;
    if (!this.showPostModal) {
      this.postForm.reset({ category: 'Just Venting' });
    }
  }

  async submitPost(): Promise<void> {
    if (this.postForm.invalid) return;

    try {
      const newPost: ForumPost = {
        content: this.postForm.value.content,
        category: this.postForm.value.category,
        anonymousName: this.userAnonymousName,
        timestamp: new Date(),
        likes: 0,
        likedBy: [],
        replies: [],
        supportGiven: 0
      };

      await this.firestore.collection('community_posts').add(newPost);
      this.togglePostModal();
      this.postForm.reset({ category: 'Just Venting' });
    } catch (error) {
      console.error('Error posting:', error);
      alert('Couldn\'t post right now. Please try again.');
    }
  }

  async likePost(post: ForumPost): Promise<void> {
    if (!post.id) return;

    const hasLiked = post.likedBy.includes(this.currentUserId);

    try {
      await this.firestore.collection('community_posts').doc(post.id).update({
        likes: hasLiked ? post.likes - 1 : post.likes + 1,
        likedBy: hasLiked
          ? post.likedBy.filter(id => id !== this.currentUserId)
          : [...post.likedBy, this.currentUserId]
      });
    } catch (error) {
      console.error('Error liking post:', error);
    }
  }

  openPost(post: ForumPost): void {
    this.selectedPost = post;
    this.replyForm.reset();
  }

  closePostDetail(): void {
    this.selectedPost = null;
    this.replyForm.reset();
  }

  async submitReply(): Promise<void> {
    if (this.replyForm.invalid || !this.selectedPost?.id) return;

    try {
      const newReply: ForumReply = {
        content: this.replyForm.value.content,
        anonymousName: this.userAnonymousName,
        timestamp: new Date(),
        likes: 0
      };

      const updatedReplies = [...(this.selectedPost.replies || []), newReply];

      await this.firestore.collection('community_posts').doc(this.selectedPost.id).update({
        replies: updatedReplies,
        supportGiven: (this.selectedPost.supportGiven || 0) + 1
      });

      this.replyForm.reset();
    } catch (error) {
      console.error('Error replying:', error);
      alert('Couldn\'t send reply. Please try again.');
    }
  }

  getTimeAgo(timestamp: Date): string {
    const now = new Date();
    const posted = timestamp instanceof Date ? timestamp : new Date(timestamp);
    const seconds = Math.floor((now.getTime() - posted.getTime()) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return posted.toLocaleDateString();
  }

  getCategoryIcon(category: string): string {
    const icons: { [key: string]: string } = {
      'Just Venting': '💭',
      'Seeking Advice': '🤝',
      'Celebrating Wins': '🎉',
      'Tough Days': '🌧️',
      'Coping Strategies': '🧘',
      'Support Needed': '💙'
    };
    return icons[category] || '💬';
  }

  goBack(): void {
    this.router.navigate(['/user-dashboard']);
  }
}
