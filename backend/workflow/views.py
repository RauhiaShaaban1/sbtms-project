from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.utils import timezone
from django.db.models import Sum, Q
import random, string

from .models import ActivityRequest, AdminReview, HODReview, ERMAXSubmission, PaymentRequest, Budget, BudgetItem, APPLICANT_ROLES
from .serializers import (
    ActivityRequestSerializer, ActivityRequestCreateSerializer,
    ActivityRequestUpdateSerializer, AdminReviewActionSerializer,
    AdminERMAXSubmitSerializer, AdminERMAXResponseSerializer,
    GeneratePaymentRequestSerializer, HODReviewActionSerializer,
    HODReviewHistorySerializer, AdminReviewHistorySerializer,
    ERMAXSubmissionSerializer, PaymentRequestSerializer,
    BudgetSerializer, BudgetItemSerializer, BudgetItemWriteSerializer,
)
from accounts.models import AuditLog, User
from notifications.models import Notification


# ── Permission Classes ────────────────────────────────────────────────────

class IsApplicant(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in APPLICANT_ROLES


class IsHOD(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'hod'


class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


# ── Notification Helpers ─────────────────────────────────────────────────

def notify(recipient, title, message, notification_type='info', link=None, sender=None):
    Notification.objects.create(
        recipient=recipient, sender=sender, title=title,
        message=message, notification_type=notification_type, link=link,
    )

def notify_role(role, title, message, notification_type='info', link=None, sender=None):
    for user in User.objects.filter(role=role, is_active=True):
        notify(user, title, message, notification_type, link=link, sender=sender)

def notify_admins(title, message, notification_type='info', link=None, sender=None, exclude_pk=None):
    qs = User.objects.filter(role='admin', is_active=True)
    if exclude_pk:
        qs = qs.exclude(pk=exclude_pk)
    for admin in qs:
        notify(admin, title, message, notification_type, link=link, sender=sender)


# ── Activity Request List/Create ─────────────────────────────────────────

class ActivityRequestListCreateView(generics.ListCreateAPIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status']
    search_fields = ['title', 'description', 'purpose', 'submitted_by__first_name', 'submitted_by__last_name', 'submitted_by__department']
    ordering_fields = ['created_at', 'expected_date', 'estimated_budget']

    def get_serializer_class(self):
        return ActivityRequestCreateSerializer if self.request.method == 'POST' else ActivityRequestSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return ActivityRequest.objects.all().select_related(
                'submitted_by', 'admin_reviewed_by', 'hod_reviewed_by', 'ermax_submitted_by')
        if user.role == 'hod':
            return ActivityRequest.objects.filter(
                status__in=['sent_to_hod', 'approved_by_hod', 'rejected_by_hod',
                            'sent_to_ermax', 'ermax_processing', 'returned_from_ermax',
                            'payment_request_generated', 'ready_for_payment', 'completed']
            ).select_related('submitted_by', 'admin_reviewed_by', 'hod_reviewed_by')
        # Applicant – own requests only
        return ActivityRequest.objects.filter(submitted_by=user).select_related(
            'submitted_by', 'admin_reviewed_by', 'hod_reviewed_by')

    def get_permissions(self):
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        ar = serializer.save(submitted_by=self.request.user, status='draft')
        AuditLog.objects.create(
            user=self.request.user, action='create', model_name='ActivityRequest',
            object_id=ar.id, description=f"Budget request '{ar.title}' created as draft",
            ip_address=self.request.META.get('REMOTE_ADDR'))


class ActivityRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'hod']:
            return ActivityRequest.objects.all().select_related(
                'submitted_by', 'admin_reviewed_by', 'hod_reviewed_by')
        return ActivityRequest.objects.filter(submitted_by=user).select_related(
            'submitted_by', 'admin_reviewed_by', 'hod_reviewed_by')

    def get_serializer_class(self):
        return ActivityRequestUpdateSerializer if self.request.method in ['PUT', 'PATCH'] else ActivityRequestSerializer

    def get_permissions(self):
        return [permissions.IsAuthenticated()]

    def perform_update(self, serializer):
        ar = serializer.save()
        AuditLog.objects.create(
            user=self.request.user, action='update', model_name='ActivityRequest',
            object_id=ar.id, description=f"Budget request '{ar.title}' updated",
            ip_address=self.request.META.get('REMOTE_ADDR'))

    def perform_destroy(self, instance):
        if instance.status != 'draft':
            raise serializers.ValidationError({'error': 'Only draft requests can be deleted.'})
        AuditLog.objects.create(
            user=self.request.user, action='delete', model_name='ActivityRequest',
            object_id=instance.id, description=f"Budget request '{instance.title}' deleted",
            ip_address=self.request.META.get('REMOTE_ADDR'))
        instance.delete()


# ── Submit Request (Applicant) ──────────────────────────────────────

class SubmitRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            ar = ActivityRequest.objects.get(pk=pk, submitted_by=request.user)
        except ActivityRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if ar.status != 'draft':
            return Response({'error': 'Only draft requests can be submitted.'}, status=status.HTTP_400_BAD_REQUEST)
        if not ar.request_letter:
            return Response({'error': 'Please upload the official request letter before submitting.'}, status=status.HTTP_400_BAD_REQUEST)

        # Generate unique reference number
        ref = None
        for _ in range(10):
            candidate = ActivityRequest.generate_reference()
            if not ActivityRequest.objects.filter(reference_number=candidate).exists():
                ref = candidate
                break
        if not ref:
            ref = f'REQ-{timezone.now().year}-{ar.id:05d}'

        ar.status = 'submitted'
        ar.reference_number = ref
        ar.save(update_fields=['status', 'reference_number', 'updated_at'])

        notify_admins(
            'New Budget Request Submitted',
            f"{request.user.full_name} submitted a budget request: '{ar.title}'. "
            f"Estimated budget: {ar.estimated_budget}. Please review.",
            'info', link=f'/workflow/admin/review/{ar.id}', sender=request.user)
        notify(request.user, 'Request Submitted Successfully',
               f"Your request '{ar.title}' has been submitted and is awaiting Admin review.",
               'success', link=f'/workflow/requests/{ar.id}')

        AuditLog.objects.create(
            user=request.user, action='submit', model_name='ActivityRequest',
            object_id=ar.id, description=f"Budget request '{ar.title}' submitted (ref: {ref})",
            ip_address=request.META.get('REMOTE_ADDR'))
        return Response(ActivityRequestSerializer(ar).data)


# ── Budget & BudgetItem Views ──────────────────────────────────────────────

class BudgetView(APIView):
    """
    GET  /workflow/requests/<pk>/budget/  → retrieve (or create empty) budget
    PATCH /workflow/requests/<pk>/budget/  → update contingency_percent
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_request(self, request, pk):
        try:
            ar = ActivityRequest.objects.get(pk=pk, submitted_by=request.user)
        except ActivityRequest.DoesNotExist:
            return None
        return ar

    def get(self, request, pk):
        ar = self._get_request(request, pk)
        if not ar:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)
        budget, _ = Budget.objects.get_or_create(activity_request=ar)
        return Response(BudgetSerializer(budget).data)

    def patch(self, request, pk):
        ar = self._get_request(request, pk)
        if not ar:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)
        if ar.status != 'draft':
            return Response({'error': 'Budget can only be edited on draft requests.'}, status=status.HTTP_400_BAD_REQUEST)
        budget, _ = Budget.objects.get_or_create(activity_request=ar)
        pct = request.data.get('contingency_percent')
        if pct is not None:
            try:
                from decimal import Decimal
                budget.contingency_percent = Decimal(str(pct))
                budget.save(update_fields=['contingency_percent', 'updated_at'])
                budget.recalculate()
            except Exception:
                return Response({'error': 'Invalid contingency percent.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response(BudgetSerializer(budget).data)


class BudgetItemListCreateView(APIView):
    """
    GET  /workflow/requests/<pk>/budget/items/
    POST /workflow/requests/<pk>/budget/items/
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_budget(self, request, pk):
        try:
            ar = ActivityRequest.objects.get(pk=pk, submitted_by=request.user)
        except ActivityRequest.DoesNotExist:
            return None, None
        budget, _ = Budget.objects.get_or_create(activity_request=ar)
        return ar, budget

    def get(self, request, pk):
        ar, budget = self._get_budget(request, pk)
        if not ar:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(BudgetItemSerializer(budget.items.all(), many=True).data)

    def post(self, request, pk):
        ar, budget = self._get_budget(request, pk)
        if not ar:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)
        if ar.status != 'draft':
            return Response({'error': 'Budget items can only be added to draft requests.'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = BudgetItemWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = serializer.save(budget=budget)
        budget.recalculate()
        return Response(BudgetItemSerializer(item).data, status=status.HTTP_201_CREATED)


class BudgetItemDetailView(APIView):
    """
    GET    /workflow/requests/<pk>/budget/items/<item_pk>/
    PATCH  /workflow/requests/<pk>/budget/items/<item_pk>/
    DELETE /workflow/requests/<pk>/budget/items/<item_pk>/
    """
    permission_classes = [permissions.IsAuthenticated]

    def _get_item(self, request, pk, item_pk):
        try:
            ar = ActivityRequest.objects.get(pk=pk, submitted_by=request.user)
            item = BudgetItem.objects.get(pk=item_pk, budget__activity_request=ar)
            return ar, item
        except (ActivityRequest.DoesNotExist, BudgetItem.DoesNotExist):
            return None, None

    def get(self, request, pk, item_pk):
        ar, item = self._get_item(request, pk, item_pk)
        if not item:
            return Response({'error': 'Item not found.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(BudgetItemSerializer(item).data)

    def patch(self, request, pk, item_pk):
        ar, item = self._get_item(request, pk, item_pk)
        if not item:
            return Response({'error': 'Item not found.'}, status=status.HTTP_404_NOT_FOUND)
        if ar.status != 'draft':
            return Response({'error': 'Budget items can only be edited on draft requests.'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = BudgetItemWriteSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        item = serializer.save()
        item.budget.recalculate()
        return Response(BudgetItemSerializer(item).data)

    def delete(self, request, pk, item_pk):
        ar, item = self._get_item(request, pk, item_pk)
        if not item:
            return Response({'error': 'Item not found.'}, status=status.HTTP_404_NOT_FOUND)
        if ar.status != 'draft':
            return Response({'error': 'Budget items can only be deleted from draft requests.'}, status=status.HTTP_400_BAD_REQUEST)
        budget = item.budget
        item.delete()
        budget.recalculate()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── Admin Review ──────────────────────────────────────────────────────────

class AdminReviewView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            ar = ActivityRequest.objects.select_related('submitted_by').get(pk=pk)
        except ActivityRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if ar.status != 'submitted':
            return Response({'error': 'This request is not pending Admin review.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = AdminReviewActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data['action']
        comment = serializer.validated_data.get('comment', '')

        ar.admin_reviewed_by = request.user
        ar.admin_comment = comment
        ar.admin_reviewed_at = timezone.now()

        if action == 'forward_to_hod':
            ar.status = 'sent_to_hod'
            ar.save(update_fields=['status', 'admin_reviewed_by', 'admin_comment', 'admin_reviewed_at', 'updated_at'])
            notify_role('hod', 'Budget Request Forwarded to You',
                        f"Admin has forwarded '{ar.title}' for your review. Budget: {ar.estimated_budget}.",
                        'info', link=f'/workflow/hod/review/{ar.id}', sender=request.user)
            notify(ar.submitted_by, 'Request Forwarded to HOD',
                   f"Your request '{ar.title}' has been reviewed by Admin and forwarded to the Head of Department.",
                   'info', link=f'/workflow/requests/{ar.id}', sender=request.user)
        else:  # reject
            ar.status = 'rejected_by_admin'
            ar.rejection_reason = comment
            ar.save(update_fields=['status', 'admin_reviewed_by', 'admin_comment', 'admin_reviewed_at', 'rejection_reason', 'updated_at'])
            notify(ar.submitted_by, 'Request Rejected by Admin',
                   f"Your request '{ar.title}' was rejected by Admin. Reason: {comment}",
                   'error', link=f'/workflow/requests/{ar.id}', sender=request.user)

        AdminReview.objects.create(activity_request=ar, reviewer=request.user, action=action, comment=comment)
        AuditLog.objects.create(
            user=request.user, action='approve' if action == 'forward_to_hod' else 'reject',
            model_name='ActivityRequest', object_id=ar.id,
            description=f"Admin {action} request '{ar.title}'",
            ip_address=request.META.get('REMOTE_ADDR'))
        return Response(ActivityRequestSerializer(ar).data)


# ── HOD Review ────────────────────────────────────────────────────────────

class HODReviewView(APIView):
    permission_classes = [IsHOD]

    def post(self, request, pk):
        try:
            ar = ActivityRequest.objects.select_related('submitted_by').get(pk=pk)
        except ActivityRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if ar.status != 'sent_to_hod':
            return Response({'error': 'This request is not pending HOD review.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = HODReviewActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data['action']
        comment = serializer.validated_data.get('comment', '')

        ar.hod_reviewed_by = request.user
        ar.hod_comment = comment
        ar.hod_reviewed_at = timezone.now()

        if action == 'approve':
            ar.status = 'approved_by_hod'
            ar.save(update_fields=['status', 'hod_reviewed_by', 'hod_comment', 'hod_reviewed_at', 'updated_at'])
            notify_admins('HOD Approved Budget Request',
                          f"HOD approved '{ar.title}'. Please submit it to ERMAX.",
                          'success', link=f'/workflow/admin/ermax/{ar.id}', sender=request.user)
            notify(ar.submitted_by, 'Request Approved by HOD',
                   f"Your request '{ar.title}' was approved by the Head of Department.",
                   'success', link=f'/workflow/requests/{ar.id}', sender=request.user)
        else:  # reject
            ar.status = 'rejected_by_hod'
            ar.rejection_reason = comment
            ar.save(update_fields=['status', 'hod_reviewed_by', 'hod_comment', 'hod_reviewed_at', 'rejection_reason', 'updated_at'])
            notify_admins('HOD Rejected Budget Request',
                          f"HOD rejected '{ar.title}'. Reason: {comment}",
                          'warning', link=f'/workflow/requests/{ar.id}', sender=request.user)
            notify(ar.submitted_by, 'Request Rejected by HOD',
                   f"Your request '{ar.title}' was rejected by the Head of Department. Reason: {comment}",
                   'error', link=f'/workflow/requests/{ar.id}', sender=request.user)

        HODReview.objects.create(activity_request=ar, reviewer=request.user, action=action, comment=comment)
        AuditLog.objects.create(
            user=request.user, action=action, model_name='ActivityRequest', object_id=ar.id,
            description=f"HOD {action}d request '{ar.title}'",
            ip_address=request.META.get('REMOTE_ADDR'))
        return Response(ActivityRequestSerializer(ar).data)


# ── Admin: Submit to ERMAX ────────────────────────────────────────────────

class AdminSubmitToERMAXView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            ar = ActivityRequest.objects.select_related('submitted_by').get(pk=pk)
        except ActivityRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if ar.status != 'approved_by_hod':
            return Response({'error': 'Only HOD-approved requests can be sent to ERMAX.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = AdminERMAXSubmitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        ermax_ref = serializer.validated_data.get('ermax_reference', '')
        notes = serializer.validated_data.get('notes', '')

        ar.status = 'sent_to_ermax'
        ar.ermax_reference = ermax_ref
        ar.ermax_submitted_by = request.user
        ar.ermax_submitted_at = timezone.now()
        ar.save(update_fields=['status', 'ermax_reference', 'ermax_submitted_by', 'ermax_submitted_at', 'updated_at'])

        ERMAXSubmission.objects.create(
            activity_request=ar, submitted_by=request.user,
            ermax_reference=ermax_ref, status='submitted', response_notes=notes)

        notify(ar.submitted_by, 'Request Submitted to ERMAX',
               f"Your request '{ar.title}' has been submitted to the SUZA ERMAX system for processing.",
               'info', link=f'/workflow/requests/{ar.id}', sender=request.user)
        AuditLog.objects.create(
            user=request.user, action='submit', model_name='ActivityRequest', object_id=ar.id,
            description=f"Request '{ar.title}' submitted to ERMAX (ref: {ermax_ref})",
            ip_address=request.META.get('REMOTE_ADDR'))
        return Response(ActivityRequestSerializer(ar).data)


# ── Admin: Record ERMAX Response ──────────────────────────────────────────

class AdminERMAXResponseView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            ar = ActivityRequest.objects.select_related('submitted_by').get(pk=pk)
        except ActivityRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if ar.status not in ['sent_to_ermax', 'ermax_processing']:
            return Response({'error': 'Request is not currently with ERMAX.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = AdminERMAXResponseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        ermax_status = serializer.validated_data['ermax_status']
        approved_amount = serializer.validated_data.get('approved_amount')
        response_notes = serializer.validated_data.get('response_notes', '')
        now = timezone.now()

        ar.ermax_response = response_notes
        ar.ermax_response_at = now

        # Update most recent ERMAXSubmission record
        sub = ar.ermax_submissions.order_by('-submitted_at').first()

        if ermax_status == 'approved':
            ar.status = 'returned_from_ermax'
            ar.approved_amount = approved_amount
            if sub:
                sub.status = 'approved'
                sub.approved_amount = approved_amount
                sub.response_notes = response_notes
                sub.response_received_at = now
                sub.save()
            ar.save(update_fields=['status', 'ermax_response', 'ermax_response_at', 'approved_amount', 'updated_at'])
            notify_admins('ERMAX Approved – Generate Payment',
                          f"ERMAX approved '{ar.title}'. Approved amount: {approved_amount}. Please generate the payment request.",
                          'success', link=f'/workflow/admin/payment/{ar.id}', sender=request.user)
            notify(ar.submitted_by, 'ERMAX Approved Your Request',
                   f"ERMAX has processed and approved your request '{ar.title}'. Approved amount: {approved_amount}.",
                   'success', link=f'/workflow/requests/{ar.id}', sender=request.user)
        else:  # rejected
            ar.status = 'rejected_by_ermax'
            ar.rejection_reason = response_notes
            if sub:
                sub.status = 'rejected'
                sub.response_notes = response_notes
                sub.response_received_at = now
                sub.save()
            ar.save(update_fields=['status', 'ermax_response', 'ermax_response_at', 'rejection_reason', 'updated_at'])
            notify(ar.submitted_by, 'Request Rejected by ERMAX',
                   f"ERMAX rejected your request '{ar.title}'. Reason: {response_notes}",
                   'error', link=f'/workflow/requests/{ar.id}', sender=request.user)

        AuditLog.objects.create(
            user=request.user, action='approve' if ermax_status == 'approved' else 'reject',
            model_name='ActivityRequest', object_id=ar.id,
            description=f"ERMAX {ermax_status} for '{ar.title}'",
            ip_address=request.META.get('REMOTE_ADDR'))
        return Response(ActivityRequestSerializer(ar).data)


# ── Admin: Generate Payment Request ──────────────────────────────────────

class AdminGeneratePaymentView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            ar = ActivityRequest.objects.select_related('submitted_by').get(pk=pk)
        except ActivityRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if ar.status != 'returned_from_ermax':
            return Response({'error': 'Payment can only be generated for ERMAX-approved requests.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = GeneratePaymentRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        ref = 'PAY-' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        payment = PaymentRequest.objects.create(
            generated_by=request.user,
            applicant=ar.submitted_by,
            amount=ar.approved_amount,
            reference_number=ref,
            notes=serializer.validated_data.get('notes', ''),
            status='released',
            released_at=timezone.now(),
        )

        ar.payment_request = payment
        ar.status = 'payment_request_generated'
        ar.save(update_fields=['status', 'payment_request', 'updated_at'])

        notify(ar.submitted_by, 'Payment Request Generated',
               f"A payment request of {ar.approved_amount} has been generated for your request '{ar.title}'. "
               f"Reference: {ref}. You can now proceed with payment.",
               'success', link=f'/workflow/requests/{ar.id}', sender=request.user)
        AuditLog.objects.create(
            user=request.user, action='approve', model_name='PaymentRequest',
            object_id=payment.id, description=f"Payment request {ref} generated for '{ar.title}'",
            ip_address=request.META.get('REMOTE_ADDR'))
        return Response(ActivityRequestSerializer(ar).data, status=status.HTTP_201_CREATED)


# ── History Views ─────────────────────────────────────────────────────────

class AdminReviewHistoryView(generics.ListAPIView):
    serializer_class = AdminReviewHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return AdminReview.objects.filter(
            activity_request_id=self.kwargs['pk']).select_related('reviewer')


class HODReviewHistoryView(generics.ListAPIView):
    serializer_class = HODReviewHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return HODReview.objects.filter(
            activity_request_id=self.kwargs['pk']).select_related('reviewer')


class ERMAXHistoryView(generics.ListAPIView):
    serializer_class = ERMAXSubmissionSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        return ERMAXSubmission.objects.filter(
            activity_request_id=self.kwargs['pk']).select_related('submitted_by')


# ── Dashboard Stats ───────────────────────────────────────────────────────

class ApplicantDashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = ActivityRequest.objects.filter(submitted_by=request.user)
        data = {
            'total_requests': qs.count(),
            'pending_requests': qs.filter(status__in=[
                'draft', 'submitted', 'under_admin_review', 'sent_to_hod',
                'approved_by_hod', 'sent_to_ermax', 'ermax_processing', 'returned_from_ermax',
            ]).count(),
            'approved_requests': qs.filter(status__in=[
                'payment_request_generated', 'ready_for_payment', 'completed'
            ]).count(),
            'rejected_requests': qs.filter(status__in=[
                'rejected_by_admin', 'rejected_by_hod', 'rejected_by_ermax'
            ]).count(),
            'total_approved_amount': float(
                qs.filter(approved_amount__isnull=False)
                  .aggregate(total=Sum('approved_amount'))['total'] or 0
            ),
            'unread_notifications': request.user.notifications.filter(is_read=False).count(),
        }
        return Response(data)


class HODDashboardView(APIView):
    permission_classes = [IsHOD]

    def get(self, request):
        qs = ActivityRequest.objects.filter(status__in=[
            'sent_to_hod', 'approved_by_hod', 'rejected_by_hod',
            'sent_to_ermax', 'ermax_processing', 'returned_from_ermax',
            'payment_request_generated', 'ready_for_payment', 'completed'
        ])
        data = {
            'pending_reviews': qs.filter(status='sent_to_hod').count(),
            'approved_requests': qs.filter(status='approved_by_hod').count(),
            'rejected_requests': qs.filter(status='rejected_by_hod').count(),
            'total_reviewed': HODReview.objects.filter(reviewer=request.user).count(),
            'unread_notifications': request.user.notifications.filter(is_read=False).count(),
        }
        return Response(data)


class AdminWorkflowDashboardView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        qs = ActivityRequest.objects.all()
        data = {
            'total_requests': qs.count(),
            'pending_admin_review': qs.filter(status='submitted').count(),
            'sent_to_hod': qs.filter(status='sent_to_hod').count(),
            'approved_by_hod': qs.filter(status='approved_by_hod').count(),
            'sent_to_ermax': qs.filter(status__in=['sent_to_ermax', 'ermax_processing']).count(),
            'returned_from_ermax': qs.filter(status='returned_from_ermax').count(),
            'payment_generated': qs.filter(status='payment_request_generated').count(),
            'completed': qs.filter(status='completed').count(),
            'rejected_total': qs.filter(status__in=[
                'rejected_by_admin', 'rejected_by_hod', 'rejected_by_ermax'
            ]).count(),
            'unread_notifications': request.user.notifications.filter(is_read=False).count(),
        }
        return Response(data)
