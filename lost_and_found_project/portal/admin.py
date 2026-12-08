from django.contrib import admin
from .models import Item

@admin.register(Item)
class ItemAdmin(admin.ModelAdmin):
    list_display = ('item_name', 'finder_name', 'location_found', 'date_received', 'status')
    list_filter = ('status', 'date_received')