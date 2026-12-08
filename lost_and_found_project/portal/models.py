from django.db import models
from django.utils import timezone

class Item(models.Model):
    STATUS_CHOICES = [
        ('Unclaimed', 'Unclaimed'),
        ('Claimed', 'Claimed'),
    ]

    # FR-01: Finder Intake
    finder_name = models.CharField(max_length=100)
    department = models.CharField(max_length=50)
    year_section = models.CharField(max_length=20)
    item_name = models.CharField(max_length=150)
    item_description = models.TextField()
    location_found = models.CharField(max_length=100)
    date_received = models.DateField(default=timezone.localdate)

    # FR-02 & FR-03: Consent & Finder Photo
    consent_given = models.BooleanField(default=False, help_text="Finder consented to photo")
    finder_photo = models.ImageField(upload_to='finder_photos/', blank=True, null=True)

    # FR-09 & FR-10: Status & History
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='Unclaimed')
    
    # FR-07 & FR-08: Claim Data (Initially blank)
    claimant_name = models.CharField(max_length=100, blank=True, null=True)
    claimant_id_number = models.CharField(max_length=20, blank=True, null=True)
    claimant_year_section = models.CharField(max_length=20, blank=True)
    claimant_department = models.CharField(max_length=50, blank=True)
    claimant_photo = models.ImageField(upload_to='claimant_photos/', blank=True, null=True)
    claimant_description = models.TextField(blank=True)
    ownership_verified = models.BooleanField(default=False)
    date_claimed = models.DateField(blank=True, null=True)

    def __str__(self):
        return f"{self.item_name} - {self.status}"