import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

interface ChatSession {
  id: string;
  userId: string;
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
export class ProfessionalDashboardComponent implements OnInit {
  userData: any = null;
  showProfileModal = false;
  showScheduleModal = false;
  showReportsModal = false;

  stats = {
    activeClients: 0,
    totalSessions: 0,
    pendingMessages: 0,
    totalHours: 0,
    responseRate: 0
  };

  activeSessions: ChatSession[] = [];
  recentActivity: any[] = [];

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
    private firestore: AngularFirestore
  ) {}

  ngOnInit(): void {
    this.loadProfessionalData();
  }

  async loadProfessionalData(): Promise<void> {
    try {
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

      // Load all data after user is authenticated
      await this.loadStats();
      await this.loadActiveSessions();
      await this.loadRecentActivity();

      console.log('Professional data loaded:', this.userData);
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
        .collection('messages')
        .where('receiverId', '==', professionalId)
        .where('timestamp', '>=', oneWeekAgo)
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
        .collection('messages')
        .where('receiverId', '==', professionalId)
        .orderBy('timestamp', 'desc')
        .limit(50)
        .get()
        .toPromise();

      const sessionsMap = new Map<string, ChatSession>();

      messagesSnapshot?.docs.forEach((doc: { data: () => any; id: any; }, index: number) => {
        const data = doc.data() as any;
        const userId = data.senderId;

        if (!sessionsMap.has(userId)) {
          sessionsMap.set(userId, {
            id: doc.id,
            userId: userId,
            clientNumber: index + 1,
            lastMessage: data.timestamp?.toDate() || new Date(),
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
        .collection('messages')
        .where('receiverId', '==', professionalId)
        .orderBy('timestamp', 'desc')
        .limit(10)
        .get()
        .toPromise();

      this.recentActivity = messagesSnapshot?.docs.map((doc: { data: () => any; }, index: number) => {
        const data = doc.data() as any;
        return {
          type: data.type === 'video-call-request' ? 'video' : 'message',
          description: data.type === 'video-call-request'
            ? 'Video call requested by client'
            : `New message from Client #${index + 1}`,
          timestamp: data.timestamp?.toDate() || new Date()
        };
      }) || [];

    } catch (error) {
      console.error('Error loading recent activity:', error);
      this.recentActivity = [];
    }
  }

  // Navigation methods
  navigateToResources(): void {
    this.router.navigate(['/resources']);
  }

  openChatSession(userId: string): void {
    this.router.navigate(['/chat-session', userId]);
  }

  // Modal methods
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

  // Profile update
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

      // Update local userData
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

  // Schedule update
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

  // Export reports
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
