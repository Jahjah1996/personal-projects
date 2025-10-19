import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FirebaseService } from '../../core/firebase.service';

@Component({
  selector: 'app-search-professional',
  templateUrl: './search-professional.component.html',
  styleUrls: ['./search-professional.component.css']
})
export class SearchProfessionalComponent implements OnInit {
  allProfessionals: any[] = [];
  filteredProfessionals: any[] = [];
  searchQuery = '';
  selectedParish = '';
  selectedSpecialization = '';
  isLoading = true;

  constructor(
    private router: Router,
    private firebaseService: FirebaseService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadProfessionals();
  }

  async loadProfessionals(): Promise<void> {
    this.isLoading = true;
    try {
      console.log('Loading verified professionals...');
      this.allProfessionals = await this.firebaseService.getVerifiedProfessionals();
      console.log('Loaded professionals:', this.allProfessionals.length);
      this.filteredProfessionals = [...this.allProfessionals];
    } catch (error) {
      console.error('Error loading professionals:', error);
      this.allProfessionals = [];
      this.filteredProfessionals = [];
    } finally {
      this.isLoading = false;
    }
  }

  filterProfessionals(): void {
    console.log('Filtering - Query:', this.searchQuery, 'Parish:', this.selectedParish, 'Specialization:', this.selectedSpecialization);

    this.filteredProfessionals = this.allProfessionals.filter(pro => {
      // Search by name
      const matchesSearch = !this.searchQuery ||
        pro.fullName.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        pro.bio?.toLowerCase().includes(this.searchQuery.toLowerCase());

      // Filter by parish
      const matchesParish = !this.selectedParish || pro.parish === this.selectedParish;

      // Filter by specialization
      const matchesSpecialization = !this.selectedSpecialization ||
        pro.specialization === this.selectedSpecialization;

      return matchesSearch && matchesParish && matchesSpecialization;
    });

    console.log('Filtered results:', this.filteredProfessionals.length);
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.selectedParish = '';
    this.selectedSpecialization = '';
    this.filteredProfessionals = [...this.allProfessionals];
  }

  startChat(professionalId: string): void {
    console.log('Starting chat with professional:', professionalId);
    this.router.navigate(['/chat-session', professionalId]);
  }

  goBack(): void {
    this.router.navigate(['/user-dashboard']);
  }
}
