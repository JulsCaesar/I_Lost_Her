from django import forms

from .models import Item


class ItemIntakeForm(forms.ModelForm):
    class Meta:
        model = Item
        fields = [
            'finder_name',
            'department',
            'year_section',
            'item_name',
            'item_description',
            'location_found',
            'date_received',
            'consent_given',
            'finder_photo',
        ]
        widgets = {
            'finder_name': forms.TextInput(attrs={'placeholder': 'Finder name'}),
            'department': forms.TextInput(attrs={'placeholder': 'Department'}),
            'year_section': forms.TextInput(attrs={'placeholder': 'Year and section'}),
            'item_name': forms.TextInput(attrs={'placeholder': 'Item name'}),
            'item_description': forms.Textarea(attrs={'placeholder': 'Describe the item', 'rows': 4}),
            'location_found': forms.TextInput(attrs={'placeholder': 'Location found'}),
            'date_received': forms.DateInput(attrs={'type': 'date'}),
            'finder_photo': forms.ClearableFileInput(attrs={'accept': 'image/*'}),
        }


class ClaimProcessingForm(forms.ModelForm):
    class Meta:
        model = Item
        fields = [
            'claimant_name',
            'claimant_id_number',
            'claimant_year_section',
            'claimant_department',
            'claimant_photo',
            'claimant_description',
            'status',
            'ownership_verified',
        ]
        widgets = {
            'claimant_name': forms.TextInput(attrs={'placeholder': 'Claimant full name'}),
            'claimant_id_number': forms.TextInput(attrs={'placeholder': 'Student ID number'}),
            'claimant_year_section': forms.TextInput(attrs={'placeholder': 'Year and section'}),
            'claimant_department': forms.TextInput(attrs={'placeholder': 'Department'}),
            'claimant_photo': forms.ClearableFileInput(attrs={'accept': 'image/*'}),
            'claimant_description': forms.Textarea(attrs={
                'placeholder': 'Describe the item as claimed',
                'rows': 3,
            }),
        }

    def clean(self):
        cleaned_data = super().clean()
        if cleaned_data.get('status') == 'Claimed':
            for field in (
                'claimant_name',
                'claimant_id_number',
                'claimant_year_section',
                'claimant_department',
                'claimant_description',
            ):
                if not cleaned_data.get(field):
                    self.add_error(field, 'This field is required to process a claim.')
            if not cleaned_data.get('ownership_verified'):
                self.add_error(
                    'ownership_verified',
                    'Verify ownership before marking this item as claimed.',
                )
        return cleaned_data
