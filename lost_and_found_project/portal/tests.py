from django.test import TestCase
from django.urls import reverse

from .models import Item


class DashboardSortingTests(TestCase):
    def setUp(self):
        self.wallet = Item.objects.create(
            finder_name='Juan Dela Cruz',
            department='BSIT',
            year_section='4-A',
            item_name='Black wallet',
            item_description='Small leather item with card slots',
            location_found='Library',
        )
        self.bottle = Item.objects.create(
            finder_name='Maria Santos',
            department='BSHM',
            year_section='2-B',
            item_name='Blue tumbler',
            item_description='Insulated drink container',
            location_found='Canteen',
        )

    def test_sort_by_location_ascending(self):
        response = self.client.get(reverse('dashboard'), {'sort': 'location_asc'})

        self.assertEqual(
            list(response.context['items']),
            [self.bottle, self.wallet],
        )

    def test_sort_by_department_ascending(self):
        response = self.client.get(reverse('dashboard'), {'sort': 'department_asc'})

        self.assertEqual(
            list(response.context['items']),
            [self.bottle, self.wallet],
        )

    def test_search_matches_item_name_description_and_finder_name(self):
        description_response = self.client.get(reverse('dashboard'), {'q': 'wallet'})
        detail_response = self.client.get(reverse('dashboard'), {'q': 'insulated'})
        finder_response = self.client.get(reverse('dashboard'), {'q': 'Maria'})

        self.assertQuerySetEqual(description_response.context['items'], [self.wallet])
        self.assertQuerySetEqual(detail_response.context['items'], [self.bottle])
        self.assertQuerySetEqual(finder_response.context['items'], [self.bottle])


class ItemIntakePageTests(TestCase):
    def test_intake_form_renders_wireframe_fields_and_preview(self):
        response = self.client.get(reverse('add_item'))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'New Item Intake Form')
        self.assertContains(response, 'Date Received')
        self.assertContains(response, 'Item Name')
        self.assertContains(response, 'Item Description')
        self.assertContains(response, 'image-preview-file')
        self.assertContains(response, 'Submit Record')
        self.assertEqual(response.context['form'].fields['date_received'].widget.input_type, 'date')
        self.assertFalse(response.context['form'].fields['date_received'].disabled)

    def test_intake_form_saves_item_record(self):
        response = self.client.post(reverse('add_item'), {
            'finder_name': 'Alex Example',
            'department': 'BSIT',
            'year_section': '3-A',
            'item_name': 'Black umbrella',
            'item_description': 'Umbrella, black with wooden handle',
            'location_found': 'Main Library',
            'date_received': '2026-10-15',
            'consent_given': 'on',
        })

        item = Item.objects.get(finder_name='Alex Example')
        self.assertRedirects(response, reverse('item_detail', args=[item.pk]))
        self.assertEqual(item.item_name, 'Black umbrella')
        self.assertEqual(item.item_description, 'Umbrella, black with wooden handle')
        self.assertEqual(str(item.date_received), '2026-10-15')
        self.assertTrue(item.consent_given)


class ClaimProcessingTests(TestCase):
    def setUp(self):
        self.item = Item.objects.create(
            finder_name='Finder Example',
            department='BSIT',
            year_section='4-A',
            item_name='Silver keychain',
            item_description='Silver keychain',
            location_found='Science Building',
        )

    def test_claim_page_renders_item_and_claim_fields(self):
        response = self.client.get(reverse('item_detail', args=[self.item.pk]))

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Selected Item Details')
        self.assertContains(response, 'Claimant Name')
        self.assertContains(response, 'Student ID No.')
        self.assertContains(response, "Claimant's Description of Item")
        self.assertContains(response, 'Ownership verified by staff')

    def test_claim_cannot_be_marked_claimed_without_verification(self):
        response = self.client.post(
            reverse('process_claim', args=[self.item.pk]),
            {
                'claimant_name': 'Alex Example',
                'claimant_id_number': '123456',
                'claimant_year_section': '3-A',
                'claimant_department': 'BSIT',
                'claimant_description': 'Silver keychain with a blue tag',
                'status': 'Claimed',
            },
        )

        self.item.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.item.status, 'Unclaimed')
        self.assertContains(response, 'Verify ownership before marking this item as claimed.')

    def test_verified_claim_saves_claimant_details_and_date(self):
        response = self.client.post(
            reverse('process_claim', args=[self.item.pk]),
            {
                'claimant_name': 'Alex Example',
                'claimant_id_number': '123456',
                'claimant_year_section': '3-A',
                'claimant_department': 'BSIT',
                'claimant_description': 'Silver keychain with a blue tag',
                'ownership_verified': 'on',
                'status': 'Claimed',
            },
        )

        self.item.refresh_from_db()
        self.assertRedirects(response, reverse('dashboard'))
        self.assertEqual(self.item.status, 'Claimed')
        self.assertEqual(self.item.claimant_year_section, '3-A')
        self.assertEqual(self.item.claimant_department, 'BSIT')
        self.assertEqual(self.item.claimant_description, 'Silver keychain with a blue tag')
        self.assertTrue(self.item.ownership_verified)
        self.assertIsNotNone(self.item.date_claimed)
