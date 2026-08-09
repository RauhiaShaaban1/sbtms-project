from rest_framework import serializers
from .models import Activity
from accounts.serializers import UserSerializer


class ActivitySerializer(serializers.ModelSerializer):
    created_by = UserSerializer(read_only=True)
    reviewed_by = UserSerializer(read_only=True)
    total_approved_expenses = serializers.ReadOnlyField()
    remaining_balance = serializers.ReadOnlyField()
    usage_percentage = serializers.ReadOnlyField()

    class Meta:
        model = Activity
        fields = [
            'id', 'name', 'description', 'start_date', 'end_date',
            'status', 'allocated_budget', 'is_balance_locked',
            'created_by', 'reviewed_by', 'review_comment', 'reviewed_at',
            'total_approved_expenses', 'remaining_balance',
            'usage_percentage', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'created_by', 'reviewed_by', 'review_comment', 'reviewed_at',
            'is_balance_locked', 'created_at', 'updated_at'
        ]


class ActivityCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Activity
        fields = [
            'name', 'description', 'start_date', 'end_date',
            'status', 'allocated_budget'
        ]

    def validate_allocated_budget(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('Allocated budget must be greater than 0.')
        return value

    def validate(self, attrs):
        if attrs.get('end_date') and attrs.get('start_date'):
            if attrs['end_date'] < attrs['start_date']:
                raise serializers.ValidationError({'end_date': 'End date must be after start date.'})
        return attrs


class ActivityReviewSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=['approve', 'reject', 'return'])
    comment = serializers.CharField(required=False, allow_blank=True)
