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

    this.professionalId = this.route.snapshot.paramMap.get('id') || '';
    this.currentUserId = this.authService.uid || '';

    // Get current user role
    const userData = await this.authService.getUserData();
    this.currentUserRole = userData?.role || 'user';

    // Get professional details
    const professional = await this.firebaseService.getProfessionalById(this.professionalId);
    if (professional) {
      this.professionalName = professional.fullName;
    }

    // Subscribe to messages
    this.messagesSubscription = this.firebaseService.getChatMessages(this.currentUserId, this.professionalId)
      .subscribe((messages: any[]) => {
        this.messages = messages;
        this.shouldScroll = true;

        // Check for video call requests
        this.checkForVideoCallRequests(messages);
      });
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
        await this.firebaseService.sendMessage({
          senderId: this.currentUserId,
          receiverId: this.professionalId,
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

      // Send video call request message
      await this.firebaseService.sendMessage({
        senderId: this.currentUserId,
        receiverId: this.professionalId,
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

      // Send acceptance message
      await this.firebaseService.sendMessage({
        senderId: this.currentUserId,
        receiverId: this.professionalId,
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
      // Get local media stream
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      if (this.localVideo) {
        this.localVideo.nativeElement.srcObject = this.localStream;
      }

      // Initialize peer connection
      this.initializePeerConnection();

      // Subscribe to incoming ICE candidates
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

    // Add local stream tracks to peer connection
    this.localStream?.getTracks().forEach(track => {
      this.peerConnection?.addTrack(track, this.localStream!);
    });

    // Handle incoming remote stream
    this.peerConnection.ontrack = (event) => {
      if (this.remoteVideo) {
        this.remoteVideo.nativeElement.srcObject = event.streams[0];
        this.remoteStream = event.streams[0];
      }
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // Send ICE candidate to remote peer via Firebase
        this.firebaseService.sendIceCandidate(
          this.currentUserId,
          this.professionalId,
          event.candidate
        ).catch((error: any) => console.error('Error sending ICE candidate:', error));
      }
    };

    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', this.peerConnection?.connectionState);

      if (this.peerConnection?.connectionState === 'failed') {
        console.error('Peer connection failed');
        this.endVideoCall();
      }
    };
  }

  private subscribeToIceCandidates(): void {
    this.iceCandidatesSubscription = this.firebaseService
      .getIceCandidates(this.professionalId, this.currentUserId)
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
    // Stop all tracks
    this.localStream?.getTracks().forEach(track => track.stop());
    this.remoteStream?.getTracks().forEach(track => track.stop());

    // Close peer connection
    this.peerConnection?.close();

    // Clear video elements
    if (this.localVideo) {
      this.localVideo.nativeElement.srcObject = null;
    }
    if (this.remoteVideo) {
      this.remoteVideo.nativeElement.srcObject = null;
    }

    // Unsubscribe from ICE candidates
    this.iceCandidatesSubscription?.unsubscribe();

    // Send end call message
    if (this.isVideoCallActive) {
      try {
        await this.firebaseService.sendMessage({
          senderId: this.currentUserId,
          receiverId: this.professionalId,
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
      // Show video call request notification for professionals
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
