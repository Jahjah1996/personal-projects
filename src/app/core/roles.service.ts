import { Injectable } from '@angular/core';

import { AuthService } from './auth.service';
import  { map, of, switchMap } from 'rxjs';
import {Firestore, doc, docData } from '@angular/fire/firestore';


@Injectable({
  providedIn: 'root'
})
export class RolesService {

  constructor(private fs: Firestore, private auth: AuthService) { }

  isAdmin$=this.auth.user$.pipe(
    switchMap(user => {
      if(!user) return of(false);
      const ref=doc(this.fs, `roles/${user.uid}`);
      return docData(ref).pipe(
        map((appUser:any) => appUser?.role === 'admin')
      );
    })
  )
}
