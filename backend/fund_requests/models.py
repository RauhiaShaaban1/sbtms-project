from django.db import models
from accounts.models import User
from activities.models import Activity
from django.core.validators import MinValueValidator


class FundRequest(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    requester = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='fund_requests'
    )
    activity = models.ForeignKey(
        Activity, on_delete=models.CASCADE, related_name='fund_requests'
    )
    amount = models.DecimalField(
        max_digits=14, decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )
    purpose = models.TextField()
    attachment = models.FileField(upload_to='attachments/', blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    reviewed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='reviewed_requests'
    )
    review_comment = models.TextField(blank=True, null=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'fund_requests'
        ordering = ['-created_at']

    def __str__(self):
        return f"Request #{self.id} by {self.requester.full_name} - {self.status}"
