from django.contrib import admin
from .models import Activity


@admin.register(Activity)
class ActivityAdmin(admin.ModelAdmin):
    list_display = ['name', 'status', 'allocated_budget', 'is_balance_locked', 'start_date', 'end_date', 'created_by']
    list_filter = ['status', 'is_balance_locked']
    search_fields = ['name', 'description']
    readonly_fields = ['created_at', 'updated_at']
