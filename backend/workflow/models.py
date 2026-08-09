from django.db import models
from django.core.validators import MinValueValidator
from accounts.models import User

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
        validators=[MinValueValidator(0.01)]
    )
    justification = models.TextField()
    # Official request letter – mandatory before submission
    request_letter = models.FileField(upload_to='request_letters/', blank=True, null=True)
    # Optional supplementary attachment
    attachment = models.FileField(upload_to='activity_requests/', blank=True, null=True)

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
