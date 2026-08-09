from django.contrib import admin
from .models import Expense


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ['id', 'activity', 'amount', 'approved_by', 'created_at']
    list_filter = ['activity']
    search_fields = ['description', 'activity__name']
    readonly_fields = ['created_at']
