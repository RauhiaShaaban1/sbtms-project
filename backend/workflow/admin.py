from django.contrib import admin
from .models import ActivityRequest, AdminReview, HODReview, ERMAXSubmission, PaymentRequest, Budget, BudgetItem


@admin.register(ActivityRequest)
class ActivityRequestAdmin(admin.ModelAdmin):
    list_display = [
        'id', 'title', 'submitted_by', 'status', 'estimated_budget',
        'approved_amount', 'expected_date', 'created_at'
    ]
    list_filter = ['status', 'expected_date']
    search_fields = ['title', 'submitted_by__email', 'submitted_by__first_name']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(AdminReview)
class AdminReviewAdmin(admin.ModelAdmin):
    list_display = ['id', 'activity_request', 'reviewer', 'action', 'timestamp']
    list_filter = ['action']
    search_fields = ['activity_request__title', 'reviewer__email']


@admin.register(HODReview)
class HODReviewAdmin(admin.ModelAdmin):
    list_display = ['id', 'activity_request', 'reviewer', 'action', 'timestamp']
    list_filter = ['action']
    search_fields = ['activity_request__title', 'reviewer__email']


@admin.register(ERMAXSubmission)
class ERMAXSubmissionAdmin(admin.ModelAdmin):
    list_display = ['id', 'activity_request', 'submitted_by', 'status', 'ermax_reference', 'submitted_at']
    list_filter = ['status']
    search_fields = ['activity_request__title', 'ermax_reference']


@admin.register(PaymentRequest)
class PaymentRequestAdmin(admin.ModelAdmin):
    list_display = ['id', 'reference_number', 'applicant', 'amount', 'status', 'generated_at']
    list_filter = ['status']
    search_fields = ['reference_number', 'applicant__email']


class BudgetItemInline(admin.TabularInline):
    model = BudgetItem
    extra = 0
    readonly_fields = ['total_cost', 'created_at']


@admin.register(Budget)
class BudgetAdmin(admin.ModelAdmin):
    list_display = ['id', 'activity_request', 'subtotal', 'contingency_percent', 'grand_total', 'created_at']
    inlines = [BudgetItemInline]
    readonly_fields = ['subtotal', 'contingency_amount', 'grand_total', 'created_at', 'updated_at']


@admin.register(BudgetItem)
class BudgetItemAdmin(admin.ModelAdmin):
    list_display = ['id', 'budget', 'category', 'description', 'quantity', 'unit_cost', 'total_cost']
    list_filter = ['category']
    search_fields = ['description', 'budget__activity_request__title']
    readonly_fields = ['total_cost', 'created_at', 'updated_at']

