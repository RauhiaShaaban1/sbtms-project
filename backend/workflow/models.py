from django.db import models
from django.core.validators import MinValueValidator
from accounts.models import User
import random, string

# Roles that can submit budget requests
APPLICANT_ROLES = ['pt_coordinator', 'fyp_coordinator', 'academic_officer']


class ActivityRequest(models.Model):
    """
    Central model for the SUZA budget request approval workflow.
    Flow: Applicant → Admin Review → HOD → Admin submits to ERMAX
          → ERMAX Processing → Admin generates Payment Request → Applicant
    """
    STATUS_CHOICES = [
        # Normal flow
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('under_admin_review', 'Under Admin Review'),
        ('sent_to_hod', 'Sent to HOD'),
        ('approved_by_hod', 'Approved by HOD'),
        ('sent_to_ermax', 'Sent to ERMAX'),
        ('ermax_processing', 'ERMAX Processing'),
        ('returned_from_ermax', 'Returned from ERMAX'),
        ('payment_request_generated', 'Payment Request Generated'),
        ('ready_for_payment', 'Ready for Payment'),
        ('completed', 'Completed'),
        # Rejection statuses
        ('rejected_by_admin', 'Rejected by Admin'),
        ('rejected_by_hod', 'Rejected by HOD'),
        ('rejected_by_ermax', 'Rejected by ERMAX'),
    ]

    # Core fields (submitted by Applicant)
    title = models.CharField(max_length=255)
    description = models.TextField()
    purpose = models.TextField()
    expected_date = models.DateField()
    estimated_budget = models.DecimalField(
        max_digits=14, decimal_places=2,
        default=0, validators=[MinValueValidator(0)]
    )
    justification = models.TextField()
    # Official request letter – mandatory before submission
    request_letter = models.FileField(upload_to='request_letters/', blank=True, null=True)
    # Optional supplementary attachment
    attachment = models.FileField(upload_to='activity_requests/', blank=True, null=True)
    # Human-readable reference number generated on submission
    reference_number = models.CharField(max_length=30, blank=True, null=True, unique=True)

    # Workflow state
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='draft')
    submitted_by = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='submitted_requests'
    )

    # Admin review fields
    admin_comment = models.TextField(blank=True, null=True)
    admin_reviewed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='admin_reviewed_requests'
    )
    admin_reviewed_at = models.DateTimeField(null=True, blank=True)

    # HOD review fields
    hod_comment = models.TextField(blank=True, null=True)
    hod_reviewed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='hod_reviewed_requests'
    )
    hod_reviewed_at = models.DateTimeField(null=True, blank=True)

    # ERMAX submission fields
    ermax_reference = models.CharField(max_length=100, blank=True, null=True)
    ermax_submitted_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='ermax_submitted_requests'
    )
    ermax_submitted_at = models.DateTimeField(null=True, blank=True)
    ermax_response = models.TextField(blank=True, null=True)
    ermax_response_at = models.DateTimeField(null=True, blank=True)
    approved_amount = models.DecimalField(
        max_digits=14, decimal_places=2, null=True, blank=True
    )

    # Rejection reason – always recorded
    rejection_reason = models.TextField(blank=True, null=True)

    # Payment Request (auto-generated after ERMAX approval)
    payment_request = models.OneToOneField(
        'PaymentRequest', on_delete=models.SET_NULL,
        null=True, blank=True, related_name='source_activity_request'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'activity_requests'
        ordering = ['-created_at']

    def __str__(self):
        return f"Request #{self.id}: {self.title} [{self.status}]"

    @staticmethod
    def generate_reference():
        """Generate a unique reference number like REQ-2026-00048."""
        from django.utils import timezone
        year = timezone.now().year
        suffix = ''.join(random.choices(string.digits, k=5))
        return f"REQ-{year}-{suffix}"


class AdminReview(models.Model):
    """Immutable audit trail for every Admin action on an ActivityRequest."""
    ACTION_CHOICES = [
        ('forward_to_hod', 'Forward to HOD'),
        ('reject', 'Reject'),
    ]

    activity_request = models.ForeignKey(
        ActivityRequest, on_delete=models.CASCADE, related_name='admin_reviews'
    )
    reviewer = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    comment = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'admin_reviews'
        ordering = ['-timestamp']

    def __str__(self):
        return f"Admin Review #{self.id} on Request #{self.activity_request_id} — {self.action}"


class HODReview(models.Model):
    """Immutable audit trail for every HOD action on an ActivityRequest."""
    ACTION_CHOICES = [
        ('approve', 'Approve'),
        ('reject', 'Reject'),
    ]

    activity_request = models.ForeignKey(
        ActivityRequest, on_delete=models.CASCADE, related_name='hod_reviews'
    )
    reviewer = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    comment = models.TextField(blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'hod_reviews'
        ordering = ['-timestamp']

    def __str__(self):
        return f"HOD Review #{self.id} on Request #{self.activity_request_id} — {self.action}"


class ERMAXSubmission(models.Model):
    """Audit trail for ERMAX submission and response."""
    STATUS_CHOICES = [
        ('submitted', 'Submitted to ERMAX'),
        ('approved', 'Approved by ERMAX'),
        ('rejected', 'Rejected by ERMAX'),
    ]

    activity_request = models.ForeignKey(
        ActivityRequest, on_delete=models.CASCADE, related_name='ermax_submissions'
    )
    submitted_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    ermax_reference = models.CharField(max_length=100, blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='submitted')
    response_notes = models.TextField(blank=True)
    approved_amount = models.DecimalField(
        max_digits=14, decimal_places=2, null=True, blank=True
    )
    submitted_at = models.DateTimeField(auto_now_add=True)
    response_received_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'ermax_submissions'
        ordering = ['-submitted_at']

    def __str__(self):
        return f"ERMAX Submission #{self.id} for Request #{self.activity_request_id} — {self.status}"


class PaymentRequest(models.Model):
    """Payment request generated by Admin after ERMAX approval."""
    STATUS_CHOICES = [
        ('generated', 'Generated'),
        ('released', 'Released to Applicant'),
        ('completed', 'Completed'),
    ]

    generated_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True,
        related_name='generated_payment_requests'
    )
    applicant = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='payment_requests'
    )
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    reference_number = models.CharField(max_length=50, unique=True)
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='generated')
    generated_at = models.DateTimeField(auto_now_add=True)
    released_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'payment_requests'
        ordering = ['-generated_at']

    def __str__(self):
        return f"Payment Request #{self.reference_number} — {self.status}"


# ── Budget Models ─────────────────────────────────────────────────────────

class Budget(models.Model):
    """
    One budget per ActivityRequest, holding aggregated totals.
    The relationship: ActivityRequest 1→1 Budget 1→N BudgetItem
    """
    activity_request = models.OneToOneField(
        ActivityRequest, on_delete=models.CASCADE, related_name='budget'
    )
    subtotal = models.DecimalField(
        max_digits=16, decimal_places=2, default=0,
        validators=[MinValueValidator(0)]
    )
    contingency_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=5  # default 5%
    )
    contingency_amount = models.DecimalField(
        max_digits=16, decimal_places=2, default=0,
        validators=[MinValueValidator(0)]
    )
    grand_total = models.DecimalField(
        max_digits=16, decimal_places=2, default=0,
        validators=[MinValueValidator(0)]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'budgets'

    def __str__(self):
        return f"Budget for Request #{self.activity_request_id} — Grand Total: {self.grand_total}"

    def recalculate(self):
        """Recalculate subtotal, contingency, and grand total from items."""
        from decimal import Decimal
        items = self.items.all()
        subtotal = sum(item.total_cost for item in items)
        contingency = (subtotal * self.contingency_percent / Decimal('100')).quantize(Decimal('0.01'))
        grand_total = subtotal + contingency
        self.subtotal = subtotal
        self.contingency_amount = contingency
        self.grand_total = grand_total
        self.save(update_fields=['subtotal', 'contingency_amount', 'grand_total', 'updated_at'])
        # Sync estimated_budget on the parent request
        self.activity_request.estimated_budget = grand_total
        self.activity_request.save(update_fields=['estimated_budget', 'updated_at'])


class BudgetItem(models.Model):
    """One line item within a Budget."""
    CATEGORY_CHOICES = [
        ('transport', 'Transport'),
        ('accommodation', 'Accommodation'),
        ('meals', 'Meals & Refreshments'),
        ('materials', 'Training Materials & Supplies'),
        ('facilitation', 'Training & Facilitation'),
        ('communication', 'Communication & Internet'),
        ('venue', 'Venue & Equipment'),
        ('safety', 'Safety & Protective Equipment'),
        ('administration', 'Administration & Documentation'),
        ('insurance', 'Insurance/Medical & Emergency'),
        ('other', 'Other'),
    ]

    budget = models.ForeignKey(
        Budget, on_delete=models.CASCADE, related_name='items'
    )
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES)
    description = models.CharField(max_length=255)
    unit = models.CharField(max_length=50)
    quantity = models.DecimalField(
        max_digits=10, decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )
    unit_cost = models.DecimalField(
        max_digits=14, decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )
    total_cost = models.DecimalField(
        max_digits=16, decimal_places=2,
        validators=[MinValueValidator(0)]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'budget_items'
        ordering = ['category', 'created_at']

    def __str__(self):
        return f"{self.get_category_display()} — {self.description} ({self.total_cost})"

    def save(self, *args, **kwargs):
        """Auto-calculate total_cost before saving."""
        from decimal import Decimal
        self.total_cost = (self.quantity * self.unit_cost).quantize(Decimal('0.01'))
        super().save(*args, **kwargs)
