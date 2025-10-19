import { Injectable } from '@angular/core';
import { AngularFireDatabase } from '@angular/fire/compat/database';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AuthService } from './auth.service';
import { firstValueFrom, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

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

export interface ChatMessage {
  id?: string;
  senderId: string;
  receiverId: string;
  text: string;
  timestamp: Date | any;
  isRead: boolean;
  type: 'text' | 'video-call-request' | 'video-call-accepted' | 'video-call-ended';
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

  // ==================== CHAT METHODS ====================

  /**
   * Send a chat message
   */
  async sendMessage(messageData: ChatMessage): Promise<void> {
    try {
      const message: ChatMessage = {
        senderId: messageData.senderId,
        receiverId: messageData.receiverId,
        text: messageData.text,
        timestamp: messageData.timestamp instanceof Date
          ? messageData.timestamp
          : new Date(messageData.timestamp),
        isRead: false,
        type: messageData.type || 'text'
      };

      console.log('Sending message:', message);

      await this.firestore.collection('messages').add(message);
      console.log('Message sent successfully');
    } catch (error) {
      console.error('Error sending message:', error);
      throw new Error('Failed to send message');
    }
  }

  /**
   * Get chat messages between two users
   */
  getChatMessages(userId1: string, userId2: string): Observable<ChatMessage[]> {
    return this.firestore.collection('messages', ref =>
      ref.orderBy('timestamp', 'asc')
    ).valueChanges({ idField: 'id' }).pipe(
      map(messages => {
        return (messages as any[])
          .filter(msg =>
            (msg.senderId === userId1 && msg.receiverId === userId2) ||
            (msg.senderId === userId2 && msg.receiverId === userId1)
          )
          .sort((a, b) => {
            const timeA = a.timestamp instanceof Date ? a.timestamp.getTime() : (a.timestamp?.toDate?.()?.getTime?.() || 0);
            const timeB = b.timestamp instanceof Date ? b.timestamp.getTime() : (b.timestamp?.toDate?.()?.getTime?.() || 0);
            return timeA - timeB;
          });
      })
    );
  }

  /**
   * Get unread message count between two users
   */
  getUnreadMessageCount(currentUserId: string, otherUserId: string): Observable<number> {
    return this.firestore.collection('messages', ref =>
      ref
        .where('receiverId', '==', currentUserId)
        .where('senderId', '==', otherUserId)
        .where('isRead', '==', false)
    ).snapshotChanges().pipe(
      map(actions => actions.length)
    );
  }

  /**
   * Mark specific conversation messages as read
   */
  async markMessagesAsRead(currentUserId: string, otherUserId: string): Promise<void> {
    try {
      const batch = this.firestore.firestore.batch();

      const snapshot = await this.firestore.collection('messages', ref =>
        ref
          .where('receiverId', '==', currentUserId)
          .where('senderId', '==', otherUserId)
          .where('isRead', '==', false)
      ).get().toPromise();

      if (!snapshot || snapshot.empty) {
        console.log('No unread messages to mark');
        return;
      }

      snapshot.docs.forEach(doc => {
        batch.update(doc.ref, { isRead: true });
      });

      await batch.commit();
      console.log(`Marked ${snapshot.size} messages as read`);
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }

  /**
   * Get list of active chat users for current user
   */
  getActiveChatUsers(currentUserId: string): Observable<any[]> {
    return this.firestore.collection('messages', ref =>
      ref.orderBy('timestamp', 'desc')
    ).valueChanges({ idField: 'id' }).pipe(
      map(messages => {
        const usersMap = new Map<string, any>();

        (messages as any[]).forEach(msg => {
          const otherUserId = msg.senderId === currentUserId ? msg.receiverId : msg.senderId;

          if (!usersMap.has(otherUserId)) {
            usersMap.set(otherUserId, {
              userId: otherUserId,
              lastMessage: msg,
              lastTimestamp: msg.timestamp instanceof Date
                ? msg.timestamp.getTime()
                : (msg.timestamp?.toDate?.()?.getTime?.() || 0),
              unreadCount: 0
            });
          }

          if (msg.receiverId === currentUserId && msg.senderId === otherUserId && !msg.isRead) {
            const user = usersMap.get(otherUserId);
            if (user) {
              user.unreadCount++;
            }
          }
        });

        return Array.from(usersMap.values())
          .sort((a, b) => b.lastTimestamp - a.lastTimestamp);
      })
    );
  }

  /**
   * Get user info by ID
   */
  async getUserById(userId: string): Promise<any> {
    try {
      const doc = await this.firestore.collection('users').doc(userId).get().toPromise();
      if (doc?.exists) {
        return { id: doc.id, ...(doc.data() as any) };
      }
      return null;
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  }

  /**
   * Get professional user by ID
   */
  async getProfessionalById(professionalId: string): Promise<any> {
    try {
      const doc = await this.firestore.collection('users').doc(professionalId).get().toPromise();
      if (doc?.exists) {
        return { id: doc.id, ...(doc.data() as any) };
      }
      return null;
    } catch (error) {
      console.error('Error fetching professional:', error);
      return null;
    }
  }

  /**
   * Send ICE candidate for WebRTC peer connection
   */
  async sendIceCandidate(
    senderId: string,
    receiverId: string,
    candidate: RTCIceCandidate
  ): Promise<void> {
    try {
      const iceData = {
        senderId,
        receiverId,
        candidate: {
          candidate: candidate.candidate,
          sdpMLineIndex: candidate.sdpMLineIndex,
          sdpMid: candidate.sdpMid
        },
        timestamp: new Date()
      };

      console.log('Sending ICE candidate:', iceData);

      await this.firestore.collection('ice-candidates').add(iceData);
      console.log('ICE candidate sent successfully');
    } catch (error) {
      console.error('Error sending ICE candidate:', error);
      throw new Error('Failed to send ICE candidate');
    }
  }

  /**
   * Get ICE candidates for WebRTC connection
   */
  getIceCandidates(senderId: string, receiverId: string): Observable<any[]> {
    return this.firestore.collection('ice-candidates', ref =>
      ref
        .where('receiverId', '==', receiverId)
        .where('senderId', '==', senderId)
        .orderBy('timestamp', 'asc')
    ).valueChanges({ idField: 'id' });
  }

  // ==================== ADMIN METHODS ====================

  /**
   * Get admin dashboard statistics
   */
  async getAdminStats(): Promise<AdminStats> {
    try {
      const usersSnapshot = await this.firestore
        .collection('users', ref => ref.where('role', '==', 'user'))
        .get()
        .toPromise();

      const profsSnapshot = await this.firestore
        .collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', true)
        )
        .get()
        .toPromise();

      const pendingSnapshot = await this.firestore
        .collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', false)
        )
        .get()
        .toPromise();

      return {
        totalUsers: usersSnapshot?.size || 0,
        activeProfessionals: profsSnapshot?.size || 0,
        totalSessions: 0,
        pendingApprovals: pendingSnapshot?.size || 0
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
      const snapshot = await this.firestore
        .collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', false)
        )
        .get()
        .toPromise();

      return snapshot?.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      })) || [];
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
      const snapshot = await this.firestore
        .collection('users', ref => ref.where('role', '==', 'user'))
        .get()
        .toPromise();

      const parishCounts: { [key: string]: number } = {};
      let total = 0;

      snapshot?.docs.forEach(doc => {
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
      const snapshot = await this.firestore
        .collection('users', ref =>
          ref.where('role', '==', 'professional').where('verified', '==', true)
        )
        .get()
        .toPromise();

      return snapshot?.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      })) || [];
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
      const snapshot = await this.firestore
        .collection('users', ref =>
          ref
            .where('role', '==', 'professional')
            .where('verified', '==', true)
            .where('parish', '==', parish)
        )
        .get()
        .toPromise();

      return snapshot?.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      })) || [];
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
      const snapshot = await this.firestore
        .collection('users', ref =>
          ref
            .where('role', '==', 'professional')
            .where('verified', '==', true)
            .where('specialization', '==', specialization)
        )
        .get()
        .toPromise();

      return snapshot?.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as any)
      })) || [];
    } catch (error) {
      console.error('Error searching professionals:', error);
      return [];
    }
  }
}
