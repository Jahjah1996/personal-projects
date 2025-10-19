import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { FirebaseService } from '../../core/firebase.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';

interface ChatSession {
  id: string;
  userId: string;
  userName: string;
  clientNumber: number;
  lastMessage: Date;
  unreadCount: number;
  messages: any[];
}

@Component({
  selector: 'app-professional-dashboard',
  templateUrl: './professional-dashboard.component.html',
  styleUrls: ['./professional-dashboard.component.css']
})
export class ProfessionalDashboardComponent implements OnInit, OnDestroy {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  userData: any = null;
  showProfileModal = false;
  showScheduleModal = false;
  showReportsModal = false;
  showChatModal = false;

  stats = {
    activeClients: 0,
    totalSessions: 0,
    pendingMessages: 0,
    totalHours: 0,
    responseRate: 0
  };

  activeSessions: ChatSession[] = [];
  recentActivity: any[] = [];
  selectedChatSession: ChatSession | null = null;
  chatMessages: any[] = [];
  messageForm!: FormGroup;
  isSending = false;

  private messagesSubscription?: Subscription;
  private activeChatUsersSubscription?: Subscription;

  // Profile form data
  profileForm = {
    fullName: '',
    email: '',
    specialization: '',
    experience: 0,
    parish: '',
    contactNumber: '',
    bio: '',
    licenseId: ''
  };

  // Schedule data
  availability = {
    monday: { enabled: true, startTime: '09:00', endTime: '17:00' },
    tuesday: { enabled: true, startTime: '09:00', endTime: '17:00' },
    wednesday: { enabled: true, startTime: '09:00', endTime: '17:00' },
    thursday: { enabled: true, startTime: '09:00', endTime: '17:00' },
    friday: { enabled: true, startTime: '09:00', endTime: '17:00' },
    saturday: { enabled: false, startTime: '09:00', endTime: '17:00' },
    sunday: { enabled: false, startTime: '09:00', endTime: '17:00' }
  };

  // Reports data
  weeklyStats = {
    sessionsThisWeek: 0,
    averageSessionDuration: 0,
    clientSatisfaction: 0,
    responseTime: 0
  };

  constructor(
    private router: Router,
    private authService: AuthService,
    private firebaseService: FirebaseService,
    private firestore: AngularFirestore,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    this.messageForm = this.fb.group({
      message: ['', Validators.required]
    });
    this.loadProfessionalData();
  }

  ngOnDestroy(): void {
    this.messagesSubscription?.unsubscribe();
    this.activeChatUsersSubscription?.unsubscribe();
  }

  async loadProfessionalData(): Promise<void> {
    try {
      console.log('Loading professional data...');
      this.userData = await this.authService.getUserData();

      if (!this.userData) {
        console.error('No user data found');
        this.router.navigate(['/login-professional']);
        return;
      }

      if (!this.userData.verified) {
        alert('Your account is pending verification by the administrator.');
        this.router.navigate(['/']);
        return;
      }

      // Initialize profile form with user data
      this.profileForm = {
        fullName: this.userData.fullName || '',
        email: this.userData.email || '',
        specialization: this.userData.specialization || '',
        experience: this.userData.experience || 0,
        parish: this.userData.parish || '',
        contactNumber: this.userData.contactNumber || '',
        bio: this.userData.bio || '',
        licenseId: this.userData.licenseId || ''
      };

      // Load availability if exists
      try {
        const availabilityDoc = await this.firestore
          .collection('professionals')
          .doc(this.userData.uid)
          .collection('settings')
          .doc('availability')
          .get()
          .toPromise();

        if (availabilityDoc?.exists) {
          this.availability = availabilityDoc.data() as any;
        }
      } catch (error) {
        console.log('No availability settings found, using defaults');
      }

      // Load all data after user is authenticated
      await this.loadStats();
      await this.loadActiveSessions();
      await this.loadRecentActivity();

      console.log('Professional data loaded:', this.userData.fullName);
    } catch (error) {
      console.error('Error loading professional data:', error);
    }
  }

  async loadStats(): Promise<void> {
    try {
      const professionalId = this.userData?.uid;
      if (!professionalId) return;

      // Get all chat messages for this professional
      const messagesSnapshot = await this.firestore
        .collection('messages', ref =>
          ref.where('receiverId', '==', professionalId)
        )
        .get()
        .toPromise();

      // Calculate unique clients
      const uniqueClients = new Set();
      let totalMessages = 0;
      let unreadMessages = 0;

      messagesSnapshot?.docs.forEach(doc => {
        const data = doc.data() as any;
        uniqueClients.add(data.senderId);
        totalMessages++;
        if (!data.isRead) {
          unreadMessages++;
        }
      });

      this.stats = {
        activeClients: uniqueClients.size,
        totalSessions: totalMessages,
        pendingMessages: unreadMessages,
        totalHours: Math.floor((totalMessages * 15) / 60),
        responseRate: totalMessages > 0 ? 95 : 0
      };

      // Calculate weekly stats
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const weeklyMessagesSnapshot = await this.firestore
        .collection('messages', ref =>
          ref.where('receiverId', '==', professionalId)
            .where('timestamp', '>=', oneWeekAgo)
        )
        .get()
        .toPromise();

      this.weeklyStats = {
        sessionsThisWeek: weeklyMessagesSnapshot?.size || 0,
        averageSessionDuration: 28,
        clientSatisfaction: 4.7,
        responseTime: 12
      };

    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  async loadActiveSessions(): Promise<void> {
    try {
      const professionalId = this.userData?.uid;
      if (!professionalId) return;

      // Get recent messages
      const messagesSnapshot = await this.firestore
        .collection('messages', ref =>
          ref
            .where('receiverId', '==', professionalId)
            .orderBy('timestamp', 'desc')
            .limit(100)
        )
        .get()
        .toPromise();

      const sessionsMap = new Map<string, ChatSession>();

      messagesSnapshot?.docs.forEach((doc, index) => {
        const data = doc.data() as any;
        const userId = data.senderId;

        if (!sessionsMap.has(userId)) {
          sessionsMap.set(userId, {
            id: userId,
            userId: userId,
            userName: `Client #${index + 1}`,
            clientNumber: index + 1,
            lastMessage: data.timestamp?.toDate?.() || new Date(),
            unreadCount: 0,
            messages: []
          });
        }

        const session = sessionsMap.get(userId)!;
        if (!data.isRead) {
          session.unreadCount++;
        }
        session.messages.push(data);
      });

      this.activeSessions = Array.from(sessionsMap.values())
        .slice(0, 10)
        .sort((a, b) => b.lastMessage.getTime() - a.lastMessage.getTime());

    } catch (error) {
      console.error('Error loading active sessions:', error);
      this.activeSessions = [];
    }
  }

  async loadRecentActivity(): Promise<void> {
    try {
      const professionalId = this.userData?.uid;
      if (!professionalId) return;

      const messagesSnapshot = await this.firestore
        .collection('messages', ref =>
          ref.where('receiverId', '==', professionalId)
            .orderBy('timestamp', 'desc')
            .limit(10)
        )
        .get()
        .toPromise();

      this.recentActivity = messagesSnapshot?.docs.map((doc, index) => {
        const data = doc.data() as any;
        return {
          type: data.type === 'video-call-request' ? 'video' : 'message',
          description: data.type === 'video-call-request'
            ? 'Video call requested by client'
            : `New message from Client #${index + 1}`,
          timestamp: data.timestamp?.toDate?.() || new Date()
        };
      }) || [];

    } catch (error) {
      console.error('Error loading recent activity:', error);
      this.recentActivity = [];
    }
  }

  // ==================== CHAT METHODS ====================

  async openChatSession(session: ChatSession): Promise<void> {
    console.log('Opening chat session with:', session.userId);

    this.selectedChatSession = session;
    this.showChatModal = true;

    // Load chat messages
    await this.loadChatMessages(session.userId);

    // Mark messages as read
    try {
      await this.firebaseService.markMessagesAsRead(this.userData.uid, session.userId);
      session.unreadCount = 0;
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }

  async loadChatMessages(clientId: string): Promise<void> {
    try {
      console.log('Loading chat messages with client:', clientId);

      // Subscribe to real-time messages
      this.messagesSubscription = this.firebaseService.getChatMessages(clientId, this.userData.uid)
        .subscribe((messages: any[]) => {
          console.log('Messages loaded:', messages.length);
          this.chatMessages = messages;

          // Auto-scroll to bottom
          setTimeout(() => this.scrollToBottom(), 100);
        });
    } catch (error) {
      console.error('Error loading chat messages:', error);
    }
  }

  async sendMessage(): Promise<void> {
    if (!this.messageForm.valid || !this.selectedChatSession || this.isSending) {
      return;
    }

    this.isSending = true;
    const messageText = this.messageForm.get('message')?.value;

    try {
      console.log('Sending message to:', this.selectedChatSession.userId);

      await this.firebaseService.sendMessage({
        senderId: this.userData.uid,
        receiverId: this.selectedChatSession.userId,
        text: messageText,
        timestamp: new Date(),
        isRead: false,
        type: 'text'
      });

      this.messageForm.reset();
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      this.isSending = false;
    }
  }

  closeChatModal(): void {
    this.showChatModal = false;
    this.selectedChatSession = null;
    this.chatMessages = [];
    this.messagesSubscription?.unsubscribe();
    this.messageForm.reset();
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop =
          this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Scroll error:', err);
    }
  }

  isCurrentUserMessage(message: any): boolean {
    return message.senderId === this.userData?.uid;
  }

  getTimeAgo(timestamp: any): string {
    try {
      const now = new Date();
      const messageDate = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
      const seconds = Math.floor((now.getTime() - messageDate.getTime()) / 1000);

      if (seconds < 60) return 'just now';
      if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
      if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
      return messageDate.toLocaleDateString();
    } catch (error) {
      console.error('Error formatting timestamp:', error);
      return 'recently';
    }
  }

  // ==================== NAVIGATION & MODALS ====================

  navigateToResources(): void {
    this.router.navigate(['/resources']);
  }

  openProfileModal(): void {
    this.showProfileModal = true;
  }

  closeProfileModal(): void {
    this.showProfileModal = false;
  }

  openScheduleModal(): void {
    this.showScheduleModal = true;
  }

  closeScheduleModal(): void {
    this.showScheduleModal = false;
  }

  openReportsModal(): void {
    this.showReportsModal = true;
  }

  closeReportsModal(): void {
    this.showReportsModal = false;
  }

  async updateProfile(): Promise<void> {
    try {
      const userId = this.userData?.uid;
      if (!userId) return;

      await this.firestore.collection('users').doc(userId).update({
        fullName: this.profileForm.fullName,
        specialization: this.profileForm.specialization,
        experience: this.profileForm.experience,
        parish: this.profileForm.parish,
        contactNumber: this.profileForm.contactNumber,
        bio: this.profileForm.bio,
        updatedAt: new Date()
      });

      this.userData = {
        ...this.userData,
        ...this.profileForm
      };

      alert('Profile updated successfully!');
      this.closeProfileModal();
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile');
    }
  }

  async updateSchedule(): Promise<void> {
    try {
      const userId = this.userData?.uid;
      if (!userId) return;

      await this.firestore
        .collection('professionals')
        .doc(userId)
        .collection('settings')
        .doc('availability')
        .set(this.availability);

      alert('Schedule updated successfully!');
      this.closeScheduleModal();
    } catch (error) {
      console.error('Error updating schedule:', error);
      alert('Failed to update schedule');
    }
  }

  exportReports(): void {
    const reportData = {
      professional: this.userData?.fullName,
      generatedAt: new Date().toISOString(),
      stats: this.stats,
      weeklyStats: this.weeklyStats,
      activeSessions: this.activeSessions.length,
      recentActivity: this.recentActivity.length
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `professional-report-${new Date().getTime()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async logout(): Promise<void> {
    try {
      await this.authService.logout();
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
