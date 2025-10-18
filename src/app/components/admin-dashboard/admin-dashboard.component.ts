import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AngularFirestore } from '@angular/fire/compat/firestore';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  stats = {
    totalUsers: 0,
    activeProfessionals: 0,
    totalSessions: 0,
    pendingApprovals: 0,
    newUsersThisWeek: 0,
    verificationRate: 0,
    avgSessionDuration: 0
  };

  engagement = {
    activeUsers: 0,
    avgSessions: 0,
    videoCalls: 0,
    resourceViews: 0
  };

  crisisMetrics = {
    highRiskFlags: 0,
    emergencyReferrals: 0,
    responseTime: 0
  };

  moodTrends: any[] = [
    { mood: 'Very Happy', count: 45, percentage: 20 },
    { mood: 'Happy', count: 78, percentage: 35 },
    { mood: 'Neutral', count: 62, percentage: 28 },
    { mood: 'Sad', count: 25, percentage: 11 },
    { mood: 'Very Sad', count: 12, percentage: 6 }
  ];

  pendingProfessionals: any[] = [];
  parishData: any[] = [];
  selectedProfessional: any = null;

  constructor(
    private router: Router,
    private authService: AuthService,
    private firestore: AngularFirestore
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadDashboardData();
  }

  async loadDashboardData(): Promise<void> {
    try {
      // Load pending professionals
      const profSnapshot = await this.firestore.collection('users', ref =>
        ref.where('role', '==', 'professional').where('verified', '==', false)
      ).get().toPromise();

      this.pendingProfessionals = profSnapshot?.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      })) || [];

      // Load stats
      const usersSnapshot = await this.firestore.collection('users', ref =>
        ref.where('role', '==', 'user')
      ).get().toPromise();

      const profsSnapshot = await this.firestore.collection('users', ref =>
        ref.where('role', '==', 'professional').where('verified', '==', true)
      ).get().toPromise();

      this.stats.totalUsers = usersSnapshot?.size || 0;
      this.stats.activeProfessionals = profsSnapshot?.size || 0;
      this.stats.newUsersThisWeek = Math.floor(this.stats.totalUsers * 0.15);
      this.stats.verificationRate = profsSnapshot?.size ? 85 : 0;
      this.stats.avgSessionDuration = 45;
      this.stats.pendingApprovals = this.pendingProfessionals.length;
      this.stats.totalSessions = Math.floor(this.stats.totalUsers * 2.5);

      // Initialize engagement metrics
      this.engagement.activeUsers = Math.floor(this.stats.totalUsers * 0.6);
      this.engagement.avgSessions = 3;
      this.engagement.videoCalls = Math.floor(this.stats.totalSessions * 0.3);
      this.engagement.resourceViews = Math.floor(this.stats.totalUsers * 1.5);

      // Initialize crisis metrics
      this.crisisMetrics.highRiskFlags = 5;
      this.crisisMetrics.emergencyReferrals = 2;
      this.crisisMetrics.responseTime = 8;

      // Load parish data
      await this.loadParishData();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }

  async loadParishData(): Promise<void> {
    try {
      const snapshot = await this.firestore.collection('users', ref =>
        ref.where('role', '==', 'user')
      ).get().toPromise();

      const parishCounts: { [key: string]: number } = {};
      let total = 0;

      snapshot?.docs.forEach(doc => {
        const data = doc.data() as any;
        const parish = data.parish || 'Unknown';
        parishCounts[parish] = (parishCounts[parish] || 0) + 1;
        total++;
      });

      this.parishData = Object.entries(parishCounts).map(([name, count]) => ({
        name,
        count,
        percentage: total > 0 ? (count / total) * 100 : 0
      })).sort((a, b) => b.count - a.count);
    } catch (error) {
      console.error('Error loading parish data:', error);
    }
  }

  getMoodColorClass(mood: string): string {
    const colorMap: { [key: string]: string } = {
      'Very Happy': 'bg-green-500',
      'Happy': 'bg-green-400',
      'Neutral': 'bg-yellow-400',
      'Sad': 'bg-orange-400',
      'Very Sad': 'bg-red-500'
    };
    return colorMap[mood] || 'bg-gray-400';
  }

  viewProfessionalDetails(professional: any): void {
    this.selectedProfessional = professional;
  }

  closeModal(): void {
    this.selectedProfessional = null;
  }

  async approveProfessional(professionalId: string): Promise<void> {
    try {
      await this.firestore.collection('users').doc(professionalId).update({
        verified: true
      });
      alert('Professional approved successfully!');
      await this.loadDashboardData();
    } catch (error) {
      console.error('Error approving professional:', error);
      alert('Failed to approve professional');
    }
  }

  async rejectProfessional(professionalId: string): Promise<void> {
    if (!confirm('Are you sure you want to reject this professional?')) {
      return;
    }

    try {
      await this.firestore.collection('users').doc(professionalId).delete();
      alert('Professional rejected and removed');
      await this.loadDashboardData();
    } catch (error) {
      console.error('Error rejecting professional:', error);
      alert('Failed to reject professional');
    }
  }

  exportAnalytics(): void {
    const analyticsData = {
      stats: this.stats,
      moodTrends: this.moodTrends,
      engagement: this.engagement,
      crisisMetrics: this.crisisMetrics,
      parishData: this.parishData,
      exportDate: new Date().toISOString()
    };

    const dataStr = JSON.stringify(analyticsData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `admin-analytics-${new Date().getTime()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async logout(): Promise<void> {
    try {
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
