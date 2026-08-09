from django.contrib import admin
from .models import FundRequest


@admin.register(FundRequest)
class FundRequestAdmin(admin.ModelAdmin):
    list_display = ['id', 'requester', 'activity', 'amount', 'status', 'reviewed_by', 'created_at']
    list_filter = ['status']
    search_fields = ['requester__email', 'purpose', 'activity__name']
    readonly_fields = ['created_at', 'updated_at', 'reviewed_at']
