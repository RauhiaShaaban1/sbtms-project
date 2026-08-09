from django.db import models
from accounts.models import User
from activities.models import Activity
from django.core.validators import MinValueValidator


class Expense(models.Model):
    fund_request = models.OneToOneField(
        'fund_requests.FundRequest', on_delete=models.CASCADE,
        related_name='expense', null=True, blank=True
    )
    activity = models.ForeignKey(
        Activity, on_delete=models.CASCADE, related_name='expenses'
    )
    approved_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name='approved_expenses'
    )
    amount = models.DecimalField(
        max_digits=14, decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'expenses'
        ordering = ['-created_at']

    def __str__(self):
        return f"Expense #{self.id} - {self.activity.name} - {self.amount}"
