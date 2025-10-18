import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';

@Component({
  selector: 'app-professional-dashboard',
  templateUrl: './professional-dashboard.component.html',
  styleUrls: ['./professional-dashboard.component.css']
})
export class ProfessionalDashboardComponent implements OnInit {
  userData: any = null;

  stats = {
    activeClients: 0,
    totalSessions: 0,
    pendingMessages: 0
  };

  activeSessions: any[] = [];

  recentActivity: any[] = [
    {
      type: 'message',
      description: 'New message from Client #42',
      timestamp: new Date(Date.now() - 1000 * 60 * 15) // 15 minutes ago
    },
    {
      type: 'session',
      description: 'Completed session with Client #38',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2) // 2 hours ago
    },
    {
      type: 'video',
      description: 'Video call scheduled with Client #45',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5) // 5 hours ago
    }
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private firestore: AngularFirestore
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadProfessionalData();
    await this.loadActiveSessions();
  }

  async loadProfessionalData(): Promise<void> {
    try {
      this.userData = await this.authService.getUserData();

      if (!this.userData) {
        console.error('No user data found');
        this.router.navigate(['/login-professional']);
        return;
      }

      // Check if professional is verified
      if (!this.userData.verified) {
        alert('Your account is pending verification by the administrator.');
        this.router.navigate(['/']);
        return;
      }

      console.log('Professional data loaded:', this.userData);

      // Load statistics
      await this.loadStats();
    } catch (error) {
      console.error('Error loading professional data:', error);
    }
  }

  async loadStats(): Promise<void> {
    try {
      // In a real app, you'd fetch this from Firebase
      // For now, we'll use mock data
      this.stats = {
        activeClients: Math.floor(Math.random() * 20) + 5,
        totalSessions: Math.floor(Math.random() * 100) + 20,
        pendingMessages: Math.floor(Math.random() * 10)
      };
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  async loadActiveSessions(): Promise<void> {
    try {
      // Mock active sessions for demonstration
      // In production, you'd query Firebase for actual chat sessions
      const mockSessions = [
        {
          userId: 'user1',
          clientNumber: 42,
          lastMessage: new Date(Date.now() - 1000 * 60 * 15),
          unreadCount: 2
        },
        {
          userId: 'user2',
          clientNumber: 38,
          lastMessage: new Date(Date.now() - 1000 * 60 * 60 * 2),
          unreadCount: 0
        },
        {
          userId: 'user3',
          clientNumber: 45,
          lastMessage: new Date(Date.now() - 1000 * 60 * 60 * 24),
          unreadCount: 1
        }
      ];

      this.activeSessions = mockSessions;
    } catch (error) {
      console.error('Error loading active sessions:', error);
      this.activeSessions = [];
    }
  }

  navigateToResources(): void {
    this.router.navigate(['/resources']);
  }

  openChatSession(userId: string): void {
    // Navigate to chat session with the user
    this.router.navigate(['/chat-session', userId]);
  }

  async logout(): Promise<void> {
    try {
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
