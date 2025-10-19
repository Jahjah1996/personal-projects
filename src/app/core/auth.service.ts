import { Injectable } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { BehaviorSubject, from, Observable } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

export interface UserRole {
  uid: string;
  email: string;
  role: 'user' | 'professional' | 'admin';
  fullName: string;
  verified: boolean;
  createdAt: Date;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private _user$ = new BehaviorSubject<any>(null);
  public user$ = this._user$.asObservable();
  private userDataCache: Map<string, any> = new Map();
  prefetchUserData(): Promise<void> {
  // Implementation for prefetching user data
  return Promise.resolve();
}

  constructor(
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore
  ) {
    this.afAuth.authState.subscribe(user => {
      this._user$.next(user);
      if (!user) {
        this.userDataCache.clear();
      }
    });
  }

  get uid(): string | null {
    return this._user$.value?.uid ?? null;
  }

  get currentUser(): any {
    return this._user$.value;
  }

  async login(email: string, password: string): Promise<any> {
    const credential = await this.afAuth.signInWithEmailAndPassword(email, password);
    const uid = credential.user?.uid;

    if (!uid) throw new Error('Failed to login');

    const userData = await this.fetchUserData(uid);
    return userData;
  }

  async registerUser(email: string, password: string, userData: any): Promise<any> {
    const credential = await this.afAuth.createUserWithEmailAndPassword(email, password);
    const uid = credential.user?.uid;

    if (!uid) throw new Error('Failed to create user');

    const userDoc = {
      uid,
      email,
      role: 'user',
      fullName: userData.fullName,
      createdAt: new Date(),
      ...userData
    };

    await this.firestore.collection('users').doc(uid).set(userDoc);
    this.userDataCache.set(uid, userDoc);

    return userDoc;
  }

  async registerProfessional(email: string, password: string, professionalData: any): Promise<any> {
    const credential = await this.afAuth.createUserWithEmailAndPassword(email, password);
    const uid = credential.user?.uid;

    if (!uid) throw new Error('Failed to create user');

    const professionalDoc = {
      uid,
      email,
      role: 'professional',
      verified: false,
      fullName: professionalData.fullName,
      licenseId: professionalData.licenseId,
      specialization: professionalData.specialization,
      experience: professionalData.experience,
      parish: professionalData.parish,
      contactNumber: professionalData.contactNumber,
      bio: professionalData.bio,
      createdAt: new Date()
    };

    await this.firestore.collection('users').doc(uid).set(professionalDoc);
    this.userDataCache.set(uid, professionalDoc);

    return professionalDoc;
  }



  async registerAdmin(email: string, password: string, adminData: any): Promise<any> {
    const credential = await this.afAuth.createUserWithEmailAndPassword(email, password);
    const uid = credential.user?.uid;

    if (!uid) throw new Error('Failed to create user');

    const adminDoc = {
      uid,
      email,
      role: 'admin',
      fullName: adminData.fullName,
      department: 'Ministry of Health',
      createdAt: new Date()
    };

    await this.firestore.collection('users').doc(uid).set(adminDoc);
    this.userDataCache.set(uid, adminDoc);

    return adminDoc;
  }

  getUserRole(): Observable<string> {
    return this.user$.pipe(
      switchMap(user => {
        if (!user) return from(['']);
        return this.firestore.collection('users').doc(user.uid).valueChanges().pipe(
          map((data: any) => data?.role || '')
        );
      })
    );
  }

  private async fetchUserData(uid: string): Promise<any> {
    const docRef = this.firestore.collection('users').doc(uid);
    const doc = await docRef.ref.get();

    if (!doc.exists) {
      throw new Error('User document does not exist');
    }

    const userData = doc.data();
    this.userDataCache.set(uid, userData);

    return userData;
  }



  async getUserData(): Promise<any> {
    if (!this.currentUser) {
      return null;
    }

    const uid = this.currentUser.uid;

    if (this.userDataCache.has(uid)) {
      return this.userDataCache.get(uid);
    }

    return await this.fetchUserData(uid);
  }

  async isVerified(): Promise<boolean> {
    if (!this.currentUser) return false;
    const userData = await this.getUserData();
    return userData?.verified !== false;
  }

  async logout(): Promise<void> {
    this.userDataCache.clear();
    await this.afAuth.signOut();
  }

  async isAuthenticated(): Promise<boolean> {
    const user = await this.afAuth.currentUser;
    return !!user;
  }
}

