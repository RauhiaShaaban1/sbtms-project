from rest_framework import serializers
from .models import Expense
from accounts.serializers import UserSerializer
from activities.serializers import ActivitySerializer


class ExpenseSerializer(serializers.ModelSerializer):
    approved_by = UserSerializer(read_only=True)
    activity = ActivitySerializer(read_only=True)

    class Meta:
        model = Expense
        fields = [
            'id', 'fund_request', 'activity', 'approved_by',
            'amount', 'description', 'created_at'
        ]
        read_only_fields = ['id', 'approved_by', 'created_at']
