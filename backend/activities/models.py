from django.db import models
from accounts.models import User
from django.core.validators import MinValueValidator


class Activity(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('pending_approval', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('returned', 'Returned for Correction'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    allocated_budget = models.DecimalField(
        max_digits=14, decimal_places=2,
        default=0, validators=[MinValueValidator(0)]
    )
    is_balance_locked = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name='created_activities'
    )
    reviewed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewed_activities'
    )
    review_comment = models.TextField(blank=True, null=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'activities'
        ordering = ['-created_at']
        verbose_name_plural = 'Activities'

    def __str__(self):
        return self.name

    @property
    def total_approved_expenses(self):
        from expenses.models import Expense
        result = self.expenses.aggregate(total=models.Sum('amount'))
        return result['total'] or 0

    @property
    def remaining_balance(self):
        return self.allocated_budget - self.total_approved_expenses

    @property
    def usage_percentage(self):
        if self.allocated_budget > 0:
            return round((self.total_approved_expenses / self.allocated_budget) * 100, 2)
        return 0

    def lock_balance(self):
        self.is_balance_locked = True
        self.save()
