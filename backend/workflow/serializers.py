from rest_framework import serializers
from .models import ActivityRequest, AdminReview, HODReview, ERMAXSubmission, PaymentRequest, Budget, BudgetItem
from accounts.serializers import UserSerializer
from sbtms.fields import FlexibleFileField
import os

LETTER_ALLOWED_EXTS  = {'.pdf', '.doc', '.docx'}
LETTER_MAX_BYTES     = 10 * 1024 * 1024   # 10 MB


def _validate_letter_file(value):
    """Shared validator for the request_letter field."""
    if value is None:
        return value
    ext = os.path.splitext(value.name)[1].lower()
    if ext not in LETTER_ALLOWED_EXTS:
        raise serializers.ValidationError(
            'Only PDF and Word documents (.pdf, .doc, .docx) are allowed for the request letter.'
        )
    if value.size > LETTER_MAX_BYTES:
        raise serializers.ValidationError(
            'The request letter must not exceed 10 MB.'
        )
    return value


class PaymentRequestSerializer(serializers.ModelSerializer):
    generated_by = UserSerializer(read_only=True)
    applicant = UserSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = PaymentRequest
        fields = [
            'id', 'generated_by', 'applicant', 'amount', 'reference_number',
            'notes', 'status', 'status_display', 'generated_at',
            'released_at', 'completed_at',
        ]
        read_only_fields = fields


# ── Budget Serializers ────────────────────────────────────────────────────

class BudgetItemSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)

    class Meta:
        model = BudgetItem
        fields = [
            'id', 'budget', 'category', 'category_display', 'description',
            'unit', 'quantity', 'unit_cost', 'total_cost', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'budget', 'total_cost', 'created_at', 'updated_at']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than 0.')
        return value

    def validate_unit_cost(self, value):
        if value <= 0:
            raise serializers.ValidationError('Unit cost must be greater than 0.')
        return value


class BudgetItemWriteSerializer(serializers.ModelSerializer):
    """Used for create/update of a single budget item."""
    class Meta:
        model = BudgetItem
        fields = ['category', 'description', 'unit', 'quantity', 'unit_cost']

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError('Quantity must be greater than 0.')
        return value

    def validate_unit_cost(self, value):
        if value <= 0:
            raise serializers.ValidationError('Unit cost must be greater than 0.')
        return value


class BudgetSerializer(serializers.ModelSerializer):
    items = BudgetItemSerializer(many=True, read_only=True)

    class Meta:
        model = Budget
        fields = [
            'id', 'activity_request', 'subtotal', 'contingency_percent',
            'contingency_amount', 'grand_total', 'items', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'activity_request', 'subtotal', 'contingency_amount',
                            'grand_total', 'created_at', 'updated_at']


class ActivityRequestSerializer(serializers.ModelSerializer):
    submitted_by = UserSerializer(read_only=True)
    admin_reviewed_by = UserSerializer(read_only=True)
    hod_reviewed_by = UserSerializer(read_only=True)
    ermax_submitted_by = UserSerializer(read_only=True)
    payment_request = PaymentRequestSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    budget = BudgetSerializer(read_only=True)

    class Meta:
        model = ActivityRequest
        fields = [
            'id', 'title', 'description', 'purpose', 'expected_date',
            'estimated_budget', 'justification', 'request_letter', 'attachment',
            'reference_number',
            'status', 'status_display', 'submitted_by',
            'admin_comment', 'admin_reviewed_by', 'admin_reviewed_at',
            'hod_comment', 'hod_reviewed_by', 'hod_reviewed_at',
            'ermax_reference', 'ermax_submitted_by', 'ermax_submitted_at',
            'ermax_response', 'ermax_response_at', 'approved_amount',
            'rejection_reason', 'payment_request',
            'budget',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'submitted_by', 'status', 'reference_number',
            'admin_comment', 'admin_reviewed_by', 'admin_reviewed_at',
            'hod_comment', 'hod_reviewed_by', 'hod_reviewed_at',
            'ermax_reference', 'ermax_submitted_by', 'ermax_submitted_at',
            'ermax_response', 'ermax_response_at', 'approved_amount',
            'rejection_reason', 'payment_request',
            'budget',
            'created_at', 'updated_at',
        ]


class ActivityRequestCreateSerializer(serializers.ModelSerializer):
    request_letter = FlexibleFileField(required=False, allow_null=True)
    attachment = FlexibleFileField(required=False, allow_null=True)

    class Meta:
        model = ActivityRequest
        fields = [
            'id', 'title', 'description', 'purpose', 'expected_date',
            'estimated_budget', 'justification', 'request_letter', 'attachment',
            'status', 'reference_number', 'created_at',
        ]
        read_only_fields = ['id', 'status', 'reference_number', 'created_at']

    def validate_estimated_budget(self, value):
        # Allow 0 because budget items will populate this later
        if value < 0:
            raise serializers.ValidationError('Estimated budget cannot be negative.')
        return value

    def validate_request_letter(self, value):
        return _validate_letter_file(value)


class ActivityRequestUpdateSerializer(serializers.ModelSerializer):
    """Only used when an applicant edits a draft request."""
    request_letter = FlexibleFileField(required=False, allow_null=True)
    attachment = FlexibleFileField(required=False, allow_null=True)

    class Meta:
        model = ActivityRequest
        fields = [
            'id', 'title', 'description', 'purpose', 'expected_date',
            'estimated_budget', 'justification', 'request_letter', 'attachment',
            'status', 'reference_number', 'created_at',
        ]
        read_only_fields = ['id', 'status', 'reference_number', 'created_at']

    def validate_request_letter(self, value):
        return _validate_letter_file(value)

    def validate(self, attrs):
        instance = self.instance
        if instance and instance.status not in ['draft']:
            raise serializers.ValidationError(
                'You can only edit requests that are in draft status.'
            )
        return attrs


# ── Admin Actions ────────────────────────────────────────────────────────────

class AdminReviewActionSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=['forward_to_hod', 'reject'])
    comment = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs['action'] == 'reject' and not attrs.get('comment', '').strip():
            raise serializers.ValidationError(
                {'comment': 'A rejection reason is required.'}
            )
        return attrs


class AdminERMAXSubmitSerializer(serializers.Serializer):
    ermax_reference = serializers.CharField(max_length=100, required=False, allow_blank=True)
    notes = serializers.CharField(required=False, allow_blank=True)


class AdminERMAXResponseSerializer(serializers.Serializer):
    """Admin records the response received from ERMAX."""
    ermax_status = serializers.ChoiceField(choices=['approved', 'rejected'])
    approved_amount = serializers.DecimalField(
        max_digits=14, decimal_places=2, required=False, allow_null=True
    )
    response_notes = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs['ermax_status'] == 'approved' and not attrs.get('approved_amount'):
            raise serializers.ValidationError(
                {'approved_amount': 'Approved amount is required when ERMAX approves.'}
            )
        if attrs['ermax_status'] == 'approved' and attrs.get('approved_amount', 0) <= 0:
            raise serializers.ValidationError(
                {'approved_amount': 'Approved amount must be greater than 0.'}
            )
        if attrs['ermax_status'] == 'rejected' and not attrs.get('response_notes', '').strip():
            raise serializers.ValidationError(
                {'response_notes': 'A rejection reason from ERMAX is required.'}
            )
        return attrs


class GeneratePaymentRequestSerializer(serializers.Serializer):
    notes = serializers.CharField(required=False, allow_blank=True)


# ── HOD Actions ────────────────────────────────────────────────────────────

class HODReviewActionSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=['approve', 'reject'])
    comment = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs['action'] == 'reject' and not attrs.get('comment', '').strip():
            raise serializers.ValidationError(
                {'comment': 'A comment is required when rejecting a request.'}
            )
        return attrs


# ── History serializers ───────────────────────────────────────────────────

class AdminReviewHistorySerializer(serializers.ModelSerializer):
    reviewer = UserSerializer(read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)

    class Meta:
        model = AdminReview
        fields = ['id', 'reviewer', 'action', 'action_display', 'comment', 'timestamp']


class HODReviewHistorySerializer(serializers.ModelSerializer):
    reviewer = UserSerializer(read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)

    class Meta:
        model = HODReview
        fields = ['id', 'reviewer', 'action', 'action_display', 'comment', 'timestamp']


class ERMAXSubmissionSerializer(serializers.ModelSerializer):
    submitted_by = UserSerializer(read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = ERMAXSubmission
        fields = [
            'id', 'submitted_by', 'ermax_reference', 'status', 'status_display',
            'response_notes', 'approved_amount', 'submitted_at', 'response_received_at',
        ]
