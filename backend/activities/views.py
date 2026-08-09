from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.utils import timezone
from .models import Activity
from .serializers import ActivitySerializer, ActivityCreateUpdateSerializer, ActivityReviewSerializer
from accounts.models import AuditLog, User
from notifications.models import Notification


class IsAdminOrFinance(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['admin', 'finance']


class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


class ActivityListCreateView(generics.ListCreateAPIView):
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'is_balance_locked']
    search_fields = ['name', 'description']
    ordering_fields = ['created_at', 'start_date', 'allocated_budget']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return ActivityCreateUpdateSerializer
        return ActivitySerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'finance']:
            return Activity.objects.all().select_related('created_by', 'reviewed_by')
        return Activity.objects.filter(created_by=user).select_related('created_by', 'reviewed_by')

    def get_permissions(self):
        if self.request.method == 'POST':
            return [permissions.IsAuthenticated()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        activity = serializer.save(created_by=self.request.user)
        if activity.status == 'draft':
            title = 'Activity Draft Created'
            message = f"Activity '{activity.name}' was saved as a draft."
        else:
            title = 'New Activity Pending Approval'
            message = f"{self.request.user.full_name} submitted activity '{activity.name}' for approval."
            for admin in User.objects.filter(role='admin', is_active=True):
                Notification.objects.create(
                    recipient=admin,
                    title=title,
                    message=message,
                    notification_type='info'
                )
        AuditLog.objects.create(
            user=self.request.user, action='create', model_name='Activity',
            object_id=activity.id,
            description=message,
            ip_address=self.request.META.get('REMOTE_ADDR')
        )


class ActivityDetailView(generics.RetrieveUpdateDestroyAPIView):
    def get_queryset(self):
        user = self.request.user
        if user.role in ['admin', 'finance']:
            return Activity.objects.all().select_related('created_by', 'reviewed_by')
        return Activity.objects.filter(created_by=user).select_related('created_by', 'reviewed_by')

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return ActivityCreateUpdateSerializer
        return ActivitySerializer

    def get_permissions(self):
        if self.request.method == 'DELETE':
            return [IsAdmin()]
        return [permissions.IsAuthenticated()]

    def perform_update(self, serializer):
        target = self.get_object()
        original_status = target.status
        if self.request.user.role != 'admin' and original_status not in ['draft', 'returned']:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('Only draft or returned activities can be edited.')
        activity = serializer.save()
        if self.request.user.role != 'admin':
            activity.status = 'pending_approval'
            activity.review_comment = ''
            activity.reviewed_by = None
            activity.reviewed_at = None
            activity.save(update_fields=['status', 'review_comment', 'reviewed_by', 'reviewed_at', 'updated_at'])
            for admin in User.objects.filter(role='admin', is_active=True):
                Notification.objects.create(
                    recipient=admin,
                    title='Activity Resubmitted',
                    message=f"{self.request.user.full_name} resubmitted activity '{activity.name}' for approval.",
                    notification_type='info'
                )
        # Auto-lock balance when completed
        if activity.status == 'completed' and not activity.is_balance_locked:
            activity.lock_balance()
            admins = User.objects.filter(role__in=['admin', 'finance'])
            for admin in admins:
                Notification.objects.create(
                    recipient=admin,
                    title='Activity Completed - Balance Locked',
                    message=f"Activity '{activity.name}' is completed. Remaining balance of {activity.remaining_balance} has been locked.",
                    notification_type='warning'
                )
        AuditLog.objects.create(
            user=self.request.user, action='update', model_name='Activity',
            object_id=activity.id,
            description=f"Activity '{activity.name}' updated",
            ip_address=self.request.META.get('REMOTE_ADDR')
        )

    def perform_destroy(self, instance):
        AuditLog.objects.create(
            user=self.request.user, action='delete', model_name='Activity',
            object_id=instance.id,
            description=f"Activity '{instance.name}' deleted",
            ip_address=self.request.META.get('REMOTE_ADDR')
        )
        instance.delete()


class ActivityLockView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            activity = Activity.objects.get(pk=pk)
            activity.lock_balance()
            return Response({'message': 'Balance locked successfully.', 'is_balance_locked': True})
        except Activity.DoesNotExist:
            return Response({'error': 'Activity not found.'}, status=status.HTTP_404_NOT_FOUND)


class ActivityReviewView(APIView):
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        try:
            activity = Activity.objects.select_related('created_by').get(pk=pk)
        except Activity.DoesNotExist:
            return Response({'error': 'Activity not found.'}, status=status.HTTP_404_NOT_FOUND)

        if activity.status not in ['submitted', 'pending_approval', 'returned']:
            return Response({'error': 'Only submitted or returned activities can be reviewed.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = ActivityReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data['action']
        comment = serializer.validated_data.get('comment', '')

        if action in ['reject', 'return'] and not comment.strip():
            return Response({'error': 'A comment is required when rejecting or returning an activity.'}, status=status.HTTP_400_BAD_REQUEST)

        status_map = {'approve': 'approved', 'reject': 'rejected', 'return': 'returned'}
        title_map = {
            'approve': 'Activity Approved',
            'reject': 'Activity Rejected',
            'return': 'Activity Returned for Correction',
        }
        type_map = {'approve': 'success', 'reject': 'error', 'return': 'warning'}

        activity.status = status_map[action]
        activity.reviewed_by = request.user
        activity.review_comment = comment
        activity.reviewed_at = timezone.now()
        activity.save(update_fields=['status', 'reviewed_by', 'review_comment', 'reviewed_at', 'updated_at'])

        if activity.created_by:
            Notification.objects.create(
                recipient=activity.created_by,
                title=title_map[action],
                message=f"Activity '{activity.name}' was {activity.status.replace('_', ' ')}."
                        + (f" Comment: {comment}" if comment else ''),
                notification_type=type_map[action]
            )

        AuditLog.objects.create(
            user=request.user,
            action=action,
            model_name='Activity',
            object_id=activity.id,
            description=f"Activity '{activity.name}' {activity.status.replace('_', ' ')}",
            ip_address=request.META.get('REMOTE_ADDR')
        )
        return Response(ActivitySerializer(activity).data)
