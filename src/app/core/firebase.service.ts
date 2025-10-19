import { Injectable } from '@angular/core';
import { AngularFireDatabase } from '@angular/fire/compat/database';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AuthService } from './auth.service';
import { firstValueFrom } from 'rxjs';

export interface MoodEntry {
  mood: string;
  intensity: number;
  note: string;
  date: string;
  timestamp: number;
  userId: string;
}

export interface AdminStats {
  totalUsers: number;
  activeProfessionals: number;
  totalSessions: number;
  pendingApprovals: number;
}

export interface ParishData {
  name: string;
  count: number;
  percentage: number;
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  constructor(
    private db: AngularFireDatabase,
    private firestore: AngularFirestore,
    private authService: AuthService
  ) {}

  // ==================== MOOD TRACKER METHODS ====================

  /**
   * Save mood entry to Realtime Database
   */
  async saveMoodEntry(moodData: any): Promise<void> {
    const userId = this.authService.uid;

    console.log('Current User ID:', userId);

    if (!userId) {
      throw new Error('User not authenticated');
    }

    const moodEntry: MoodEntry = {
      mood: moodData.mood,
      intensity: moodData.intensity,
      note: moodData.note || '',
      userId,
      date: moodData.date instanceof Date ? moodData.date.toISOString() : moodData.date,
      timestamp: moodData.timestamp || Date.now()
    };

    console.log('Saving mood entry:', moodEntry);

    try {
      await this.db.list(`moods/${userId}`).push(moodEntry);
      console.log('Mood saved successfully!');
    } catch (error: any) {
      console.error('Firebase error:', error);
      throw new Error(`Failed to save mood: ${error.message}`);
    }
  }

  /**
   * Get recent moods for the current user
   */
  async getRecentMoods(limit: number = 7): Promise<MoodEntry[]> {
    const userId = this.authService.uid;

    if (!userId) {
      throw new Error('User not authenticated');
    }

    try {
      const snapshot = await firstValueFrom(
        this.db.list<MoodEntry>(`moods/${userId}`, ref =>
          ref.orderByChild('timestamp').limitToLast(limit)
        ).valueChanges()
      );

      if (!snapshot || snapshot.length === 0) {
        return [];
      }

      return snapshot.reverse();
    } catch (error) {
      console.error('Error fetching moods:', error);
      return [];
    }
  }

  /**
   * Get all moods for the current user
   */
  async getAllUserMoods(): Promise<MoodEntry[]> {
    const userId = this.authService.uid;

    if (!userId) {
      throw new Error('User not authenticated');
    }

    try {
      const snapshot = await firstValueFrom(
        this.db.list<MoodEntry>(`moods/${userId}`, ref =>
          ref.orderByChild('timestamp')
        ).valueChanges()
      );

      if (!snapshot || snapshot.length === 0) {
        return [];
      }

      return snapshot.reverse();
    } catch (error) {
      console.error('Error fetching all moods:', error);
      return [];
    }
  }

  /**
   * Get mood statistics for a given period
   */
  async getMoodStats(days: number = 30): Promise<any> {
    const moods = await this.getRecentMoods(days);

    const stats = {
      total: moods.length,
      positive: 0,
      neutral: 0,
      negative: 0,
      averageIntensity: 0
    };

    if (moods.length === 0) {
      return stats;
    }

    let totalIntensity = 0;

    moods.forEach(mood => {
      totalIntensity += mood.intensity;

      if (['Very Happy', 'Happy'].includes(mood.mood)) {
        stats.positive++;
      } else if (['Neutral'].includes(mood.mood)) {
        stats.neutral++;
      } else {
        stats.negative++;
      }
    });

    stats.averageIntensity = totalIntensity / moods.length;

    return stats;
  }

  // ==================== ADMIN METHODS ====================

  /**
   * Get admin dashboard statistics
   */
  async getAdminStats(): Promise<AdminStats> {
    try {
      const usersSnapshot = await firstValueFrom(
        this.firestore.collection('users', ref => ref.where('role', '==', 'user')).get()
      );

      const profsSnapshot = await firstValueFrom(
        this.firestore.collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', true)
        ).get()
      );

      const pendingSnapshot = await firstValueFrom(
        this.firestore.collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', false)
        ).get()
      );

      return {
        totalUsers: usersSnapshot.size,
        activeProfessionals: profsSnapshot.size,
        totalSessions: 0,
        pendingApprovals: pendingSnapshot.size
      };
    } catch (error) {
      console.error('Error getting admin stats:', error);
      return {
        totalUsers: 0,
        activeProfessionals: 0,
        totalSessions: 0,
        pendingApprovals: 0
      };
    }
  }

  /**
   * Get pending professional approvals
   */
  async getPendingProfessionals(): Promise<any[]> {
    try {
      const snapshot = await firstValueFrom(
        this.firestore.collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', false)
        ).get()
      );

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      }));
    } catch (error) {
      console.error('Error getting pending professionals:', error);
      return [];
    }
  }

  /**
   * Get user distribution by parish
   */
  async getUsersByParish(): Promise<ParishData[]> {
    try {
      const snapshot = await firstValueFrom(
        this.firestore.collection('users', ref => ref.where('role', '==', 'user')).get()
      );

      const parishCounts: { [key: string]: number } = {};
      let total = 0;

      snapshot.docs.forEach(doc => {
        const data = doc.data() as any;
        const parish = data.parish || 'Unknown';
        parishCounts[parish] = (parishCounts[parish] || 0) + 1;
        total++;
      });

      return Object.entries(parishCounts)
        .map(([name, count]) => ({
          name,
          count,
          percentage: total > 0 ? (count / total) * 100 : 0
        }))
        .sort((a, b) => b.count - a.count);
    } catch (error) {
      console.error('Error getting users by parish:', error);
      return [];
    }
  }

  /**
   * Approve a professional
   */
  async approveProfessional(professionalId: string): Promise<void> {
    try {
      await this.firestore.collection('users').doc(professionalId).update({
        verified: true
      });
    } catch (error) {
      console.error('Error approving professional:', error);
      throw error;
    }
  }

  /**
   * Reject a professional (delete their account)
   */
  async rejectProfessional(professionalId: string): Promise<void> {
    try {
      await this.firestore.collection('users').doc(professionalId).delete();
    } catch (error) {
      console.error('Error rejecting professional:', error);
      throw error;
    }
  }

  // ==================== PROFESSIONAL SEARCH METHODS ====================

  /**
   * Get all verified professionals
   */
  async getVerifiedProfessionals(): Promise<any[]> {
    try {
      const snapshot = await firstValueFrom(
        this.firestore.collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', true)
        ).get()
      );

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      }));
    } catch (error) {
      console.error('Error getting professionals:', error);
      return [];
    }
  }

  /**
   * Search professionals by parish
   */
  async searchProfessionalsByParish(parish: string): Promise<any[]> {
    try {
      const snapshot = await firstValueFrom(
        this.firestore.collection('users', ref =>
          ref.where('role', '==', 'professional')
            .where('verified', '==', true)
            .where('parish', '==', parish)
        ).get()
      );

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      }));
    } catch (error) {
      console.error('Error searching professionals:', error);
      return [];
    }
  }

  /**
   * Search professionals by specialization
   */
  async searchProfessionalsBySpecialization(specialization: string): Promise<any[]> {
    try {
      const snapshot = await firstValueFrom(
        this.firestore.collection('users', ref =>
          ref.where('role', '==', 'professional')
            .where('verified', '==', true)
            .where('specialization', '==', specialization)
        ).get()
      );

      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      }));
    } catch (error) {
      console.error('Error searching professionals:', error);
      return [];
    }
  }
}
