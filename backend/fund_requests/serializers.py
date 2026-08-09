from rest_framework import serializers
from .models import FundRequest
from accounts.serializers import UserSerializer
from activities.models import Activity
from activities.serializers import ActivitySerializer
from sbtms.fields import FlexibleFileField


class FundRequestSerializer(serializers.ModelSerializer):
    requester   = UserSerializer(read_only=True)
    activity    = ActivitySerializer(read_only=True)
    activity_id = serializers.PrimaryKeyRelatedField(
        queryset=Activity.objects.all(), source='activity', write_only=True
    )
    reviewed_by = UserSerializer(read_only=True)
    attachment  = FlexibleFileField(required=False, allow_null=True)

    class Meta:
        model = FundRequest
        fields = [
            'id', 'requester', 'activity', 'activity_id', 'amount',
            'purpose', 'attachment', 'status', 'reviewed_by',
            'review_comment', 'reviewed_at', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'requester', 'status', 'reviewed_by',
                            'review_comment', 'reviewed_at', 'created_at', 'updated_at']


class FundRequestCreateSerializer(serializers.ModelSerializer):
    activity_id = serializers.PrimaryKeyRelatedField(
        queryset=Activity.objects.filter(status='approved'),
        source='activity'
    )
    attachment  = FlexibleFileField(required=False, allow_null=True)

    class Meta:
        model = FundRequest
        fields = ['activity_id', 'amount', 'purpose', 'attachment']

    def validate_amount(self, value):
        if value is not None and value <= 0:
            raise serializers.ValidationError('Requested amount must be greater than 0.')
        return value

    def validate(self, attrs):
        activity = attrs.get('activity')
        amount   = attrs.get('amount')
        if activity and amount:
            if activity.status != 'approved':
                raise serializers.ValidationError(
                    'Only approved activities are eligible for fund requests.'
                )
            if activity.is_balance_locked:
                raise serializers.ValidationError(
                    'This activity balance is locked. No new requests can be made.'
                )
            if amount > activity.remaining_balance:
                raise serializers.ValidationError(
                    f'Requested amount exceeds remaining balance of {activity.remaining_balance}.'
                )
        return attrs


class ReviewRequestSerializer(serializers.Serializer):
    action  = serializers.ChoiceField(choices=['approve', 'reject'])
    comment = serializers.CharField(required=False, allow_blank=True)
