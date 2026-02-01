import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { FirebaseService } from '../../core/firebase.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-chat-session',
  templateUrl: './chat-session.component.html',
  styleUrls: ['./chat-session.component.css']
})
export class ChatSessionComponent implements OnInit, AfterViewChecked, OnDestroy {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  @ViewChild('localVideo') localVideo!: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') remoteVideo!: ElementRef<HTMLVideoElement>;

  messageForm!: FormGroup;
  messages: any[] = [];
  professionalId: string = '';
  clientId: string = ''; // NEW: For professionals chatting with clients
  professionalName: string = 'Counselor';
  currentUserId: string = '';
  currentUserRole: string = '';
  isSending = false;
  private shouldScroll = false;
  private messagesSubscription?: Subscription;
  private iceCandidatesSubscription?: Subscription;

  // Video call properties
  isVideoCallActive = false;
  isVideoCallRequested = false;
  localStream?: MediaStream;
  remoteStream?: MediaStream;
  peerConnection?: RTCPeerConnection;
  isAudioMuted = false;
  isVideoMuted = false;
  private isInitiator = false;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private firebaseService: FirebaseService
  ) {}

  async ngOnInit(): Promise<void> {
    this.messageForm = this.fb.group({
      message: ['', Validators.required]
    });

    // Get current user info
    this.currentUserId = this.authService.uid || '';
    const userData = await this.authService.getUserData();
    this.currentUserRole = userData?.role || 'user';

    // FIXED: Handle both user and professional scenarios
    if (this.currentUserRole === 'professional') {
      // Professional is chatting with a client
      this.clientId = this.route.snapshot.paramMap.get('id') || '';
      
      if (!this.clientId) {
        console.error('No client ID provided');
        this.router.navigate(['/professional-dashboard']);
        return;
      }

      // Get client info (display as anonymous)
      this.professionalName = `Client #${this.clientId.substring(0, 6)}`;
      
      console.log('Professional chatting with client:', this.clientId);
    } else {
      // User is chatting with a professional
      this.professionalId = this.route.snapshot.paramMap.get('id') || '';
      
      if (!this.professionalId) {
        console.error('No professional ID provided');
        this.router.navigate(['/search-professional']);
        return;
      }

      // Get professional details
      const professional = await this.firebaseService.getProfessionalById(this.professionalId);
      if (professional) {
        this.professionalName = professional.fullName;
      }
      
      console.log('User chatting with professional:', this.professionalId);
    }

    // Subscribe to messages
    await this.loadMessages();
  }

  async loadMessages(): Promise<void> {
    try {
      // FIXED: Determine the other party's ID based on role
      const otherUserId = this.currentUserRole === 'professional' 
        ? this.clientId 
        : this.professionalId;

      console.log('Loading messages between:', this.currentUserId, 'and', otherUserId);

      this.messagesSubscription = this.firebaseService
        .getChatMessages(this.currentUserId, otherUserId)
        .subscribe((messages: any[]) => {
          console.log('Messages loaded:', messages.length);
          this.messages = messages;
          this.shouldScroll = true;

          // Check for video call requests
          this.checkForVideoCallRequests(messages);

          // Mark messages as read
          this.markMessagesAsRead(otherUserId);
        });
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }

  private async markMessagesAsRead(otherUserId: string): Promise<void> {
    try {
      await this.firebaseService.markMessagesAsRead(this.currentUserId, otherUserId);
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  ngOnDestroy(): void {
    this.messagesSubscription?.unsubscribe();
    this.iceCandidatesSubscription?.unsubscribe();
    this.endVideoCall();
  }

  async sendMessage(): Promise<void> {
    if (this.messageForm.valid && !this.isSending) {
      this.isSending = true;
      const messageText = this.messageForm.get('message')?.value;

      try {
        // FIXED: Determine receiver based on role
        const receiverId = this.currentUserRole === 'professional' 
          ? this.clientId 
          : this.professionalId;

        console.log('Sending message to:', receiverId);

        await this.firebaseService.sendMessage({
          senderId: this.currentUserId,
          receiverId: receiverId,
          text: messageText,
          timestamp: new Date(),
          isRead: false,
          type: 'text'
        });

        this.messageForm.reset();
        this.shouldScroll = true;
      } catch (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Please try again.');
      } finally {
        this.isSending = false;
      }
    }
  }

  // ==================== VIDEO CALL METHODS ====================

  async requestVideoCall(): Promise<void> {
    try {
      this.isInitiator = true;

      const receiverId = this.currentUserRole === 'professional' 
        ? this.clientId 
        : this.professionalId;

      await this.firebaseService.sendMessage({
        senderId: this.currentUserId,
        receiverId: receiverId,
        text: '📹 Video call requested',
        timestamp: new Date(),
        isRead: false,
        type: 'video-call-request'
      });

      this.isVideoCallRequested = true;
      alert('Video call request sent. Waiting for response...');
    } catch (error) {
      console.error('Error requesting video call:', error);
      alert('Failed to request video call');
    }
  }

  async acceptVideoCall(): Promise<void> {
    try {
      this.isInitiator = false;
      await this.startVideoCall();

      const receiverId = this.currentUserRole === 'professional' 
        ? this.clientId 
        : this.professionalId;

      await this.firebaseService.sendMessage({
        senderId: this.currentUserId,
        receiverId: receiverId,
        text: '✅ Video call accepted',
        timestamp: new Date(),
        isRead: false,
        type: 'video-call-accepted'
      });
    } catch (error) {
      console.error('Error accepting video call:', error);
      alert('Failed to start video call');
    }
  }

  async startVideoCall(): Promise<void> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      if (this.localVideo) {
        this.localVideo.nativeElement.srcObject = this.localStream;
      }

      this.initializePeerConnection();
      this.subscribeToIceCandidates();

      this.isVideoCallActive = true;
      this.isVideoCallRequested = false;
    } catch (error) {
      console.error('Error starting video call:', error);
      alert('Could not access camera/microphone. Please check permissions.');
    }
  }

  private initializePeerConnection(): void {
    const configuration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };

    this.peerConnection = new RTCPeerConnection(configuration);

    this.localStream?.getTracks().forEach(track => {
      this.peerConnection?.addTrack(track, this.localStream!);
    });

    this.peerConnection.ontrack = (event) => {
      if (this.remoteVideo) {
        this.remoteVideo.nativeElement.srcObject = event.streams[0];
        this.remoteStream = event.streams[0];
      }
    };

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        const receiverId = this.currentUserRole === 'professional' 
          ? this.clientId 
          : this.professionalId;
          
        this.firebaseService.sendIceCandidate(
          this.currentUserId,
          receiverId,
          event.candidate
        ).catch((error: any) => console.error('Error sending ICE candidate:', error));
      }
    };

    this.peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', this.peerConnection?.connectionState);

      if (this.peerConnection?.connectionState === 'failed') {
        console.error('Peer connection failed');
        this.endVideoCall();
      }
    };
  }

  private subscribeToIceCandidates(): void {
    const otherUserId = this.currentUserRole === 'professional' 
      ? this.clientId 
      : this.professionalId;

    this.iceCandidatesSubscription = this.firebaseService
      .getIceCandidates(otherUserId, this.currentUserId)
      .subscribe(
        (candidates: any[]) => {
          candidates.forEach(iceCandidateData => {
            if (this.peerConnection && iceCandidateData.candidate) {
              try {
                const iceCandidate = new RTCIceCandidate({
                  candidate: iceCandidateData.candidate.candidate,
                  sdpMLineIndex: iceCandidateData.candidate.sdpMLineIndex,
                  sdpMid: iceCandidateData.candidate.sdpMid
                });

                this.peerConnection.addIceCandidate(iceCandidate);
              } catch (error) {
                console.error('Error adding ICE candidate:', error);
              }
            }
          });
        },
        (error) => {
          console.error('Error receiving ICE candidates:', error);
        }
      );
  }

  toggleAudio(): void {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        this.isAudioMuted = !audioTrack.enabled;
      }
    }
  }

  toggleVideo(): void {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        this.isVideoMuted = !videoTrack.enabled;
      }
    }
  }

  async endVideoCall(): Promise<void> {
    this.localStream?.getTracks().forEach(track => track.stop());
    this.remoteStream?.getTracks().forEach(track => track.stop());
    this.peerConnection?.close();

    if (this.localVideo) {
      this.localVideo.nativeElement.srcObject = null;
    }
    if (this.remoteVideo) {
      this.remoteVideo.nativeElement.srcObject = null;
    }

    this.iceCandidatesSubscription?.unsubscribe();

    if (this.isVideoCallActive) {
      try {
        const receiverId = this.currentUserRole === 'professional' 
          ? this.clientId 
          : this.professionalId;

        await this.firebaseService.sendMessage({
          senderId: this.currentUserId,
          receiverId: receiverId,
          text: '📵 Video call ended',
          timestamp: new Date(),
          isRead: false,
          type: 'video-call-ended'
        });
      } catch (error) {
        console.error('Error sending end call message:', error);
      }
    }

    this.isVideoCallActive = false;
    this.isVideoCallRequested = false;
    this.localStream = undefined;
    this.remoteStream = undefined;
    this.peerConnection = undefined;
    this.isInitiator = false;
  }

  private checkForVideoCallRequests(messages: any[]): void {
    const latestMessage = messages[messages.length - 1];

    if (latestMessage && latestMessage.type === 'video-call-request' &&
        latestMessage.senderId !== this.currentUserId &&
        !this.isVideoCallActive) {
      if (this.currentUserRole === 'professional') {
        this.isVideoCallRequested = true;
      }
    }
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {
      console.error('Scroll error:', err);
    }
  }

  goBack(): void {
    if (this.currentUserRole === 'professional') {
      this.router.navigate(['/professional-dashboard']);
    } else {
      this.router.navigate(['/search-professional']);
    }
  }
}