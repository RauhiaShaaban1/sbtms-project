from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.utils import timezone
from .models import FundRequest
from .serializers import FundRequestSerializer, FundRequestCreateSerializer, ReviewRequestSerializer
from expenses.models import Expense
from notifications.models import Notification
from accounts.models import AuditLog


class IsAdminOrFinance(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['admin', 'finance']


class FundRequestListCreateView(generics.ListCreateAPIView):
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'activity']
    search_fields = ['purpose', 'requester__first_name', 'requester__last_name']
    ordering_fields = ['created_at', 'amount', 'status']

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'finance']:
            return FundRequest.objects.all().select_related('requester', 'activity', 'reviewed_by')
        return FundRequest.objects.filter(requester=user).select_related('requester', 'activity', 'reviewed_by')

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return FundRequestCreateSerializer
        return FundRequestSerializer

    def perform_create(self, serializer):
        request_obj = serializer.save(requester=self.request.user)
        # Notify finance officers
        from accounts.models import User
        staff = User.objects.filter(role='finance', is_active=True)
        for member in staff:
            Notification.objects.create(
                recipient=member,
                title='New Fund Request',
                message=f"{self.request.user.full_name} submitted a fund request of {request_obj.amount} for '{request_obj.activity.name}'.",
                notification_type='info'
            )
        AuditLog.objects.create(
            user=self.request.user, action='create', model_name='FundRequest',
            object_id=request_obj.id,
            description=f"Fund request #{request_obj.id} submitted for {request_obj.amount}",
            ip_address=self.request.META.get('REMOTE_ADDR')
        )


class FundRequestDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = FundRequestSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'finance']:
            return FundRequest.objects.all()
        return FundRequest.objects.filter(requester=user)

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsAdminOrFinance()]
        return [permissions.IsAuthenticated()]


class ReviewFundRequestView(APIView):
    permission_classes = [IsAdminOrFinance]

    def post(self, request, pk):
        try:
            fund_request = FundRequest.objects.get(pk=pk)
        except FundRequest.DoesNotExist:
            return Response({'error': 'Request not found.'}, status=status.HTTP_404_NOT_FOUND)

        if fund_request.status != 'pending':
            return Response({'error': 'This request has already been reviewed.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = ReviewRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data['action']
        comment = serializer.validated_data.get('comment', '')

        fund_request.reviewed_by = request.user
        fund_request.review_comment = comment
        fund_request.reviewed_at = timezone.now()

        if action == 'approve':
            # Check balance again at approval time
            activity = fund_request.activity
            if fund_request.amount > activity.remaining_balance:
                return Response(
                    {'error': f'Insufficient balance. Available: {activity.remaining_balance}'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            fund_request.status = 'approved'
            fund_request.save()

            # Auto-create expense record
            Expense.objects.create(
                fund_request=fund_request,
                activity=activity,
                approved_by=request.user,
                amount=fund_request.amount,
                description=fund_request.purpose
            )

            # Check for low balance warning (< 20% remaining)
            new_remaining = activity.remaining_balance
            if activity.allocated_budget > 0:
                pct = (new_remaining / activity.allocated_budget) * 100
                if pct < 20:
                    from accounts.models import User
                    staff = User.objects.filter(role__in=['admin', 'finance'])
                    for member in staff:
                        Notification.objects.create(
                            recipient=member,
                            title='Low Budget Alert',
                            message=f"Activity '{activity.name}' has only {round(pct, 1)}% budget remaining ({new_remaining}).",
                            notification_type='warning'
                        )

            Notification.objects.create(
                recipient=fund_request.requester,
                title='Fund Request Approved',
                message=f"Your fund request of {fund_request.amount} for '{activity.name}' has been approved.",
                notification_type='success'
            )
            AuditLog.objects.create(
                user=request.user, action='approve', model_name='FundRequest',
                object_id=fund_request.id,
                description=f"Request #{fund_request.id} approved for {fund_request.amount}",
                ip_address=request.META.get('REMOTE_ADDR')
            )
        else:
            fund_request.status = 'rejected'
            fund_request.save()
            Notification.objects.create(
                recipient=fund_request.requester,
                title='Fund Request Rejected',
                message=f"Your fund request of {fund_request.amount} for '{fund_request.activity.name}' was rejected. Reason: {comment}",
                notification_type='error'
            )
            AuditLog.objects.create(
                user=request.user, action='reject', model_name='FundRequest',
                object_id=fund_request.id,
                description=f"Request #{fund_request.id} rejected",
                ip_address=request.META.get('REMOTE_ADDR')
            )

        return Response(FundRequestSerializer(fund_request).data)


class PendingRequestsView(generics.ListAPIView):
    serializer_class = FundRequestSerializer
    permission_classes = [IsAdminOrFinance]

    def get_queryset(self):
        return FundRequest.objects.filter(status='pending').select_related(
            'requester', 'activity', 'reviewed_by'
        )
