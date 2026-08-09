from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from .serializers import UserSerializer, RegisterSerializer, ChangePasswordSerializer, ProfileUpdateSerializer, CreateUserSerializer, CustomTokenObtainPairSerializer
from .models import AuditLog

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            user = User.objects.get(email=request.data.get('email'))
            AuditLog.objects.create(
                user=user, action='login', model_name='User',
                object_id=user.id, description=f"{user.full_name} logged in",
                ip_address=request.META.get('REMOTE_ADDR')
            )
        return response


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
            AuditLog.objects.create(
                user=request.user, action='logout', model_name='User',
                object_id=request.user.id,
                description=f"{request.user.full_name} logged out",
                ip_address=request.META.get('REMOTE_ADDR')
            )
            return Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)
        except Exception:
            return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        AuditLog.objects.create(
            user=user, action='create', model_name='User',
            object_id=user.id, description=f"New user {user.full_name} registered",
            ip_address=request.META.get('REMOTE_ADDR')
        )
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class ProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ProfileUpdateSerializer

    def get_object(self):
        return self.request.user

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return UserSerializer
        return ProfileUpdateSerializer


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user

        if not user.check_password(serializer.validated_data['old_password']):
            return Response(
                {'old_password': ['Current password is incorrect. Please try again.']},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Save new password and set must_change_password to False
        user.set_password(serializer.validated_data['new_password'])
        user.must_change_password = False
        user.save(update_fields=['password', 'must_change_password', 'updated_at'])

        # Issue new tokens so the session refreshes securely
        refresh = RefreshToken.for_user(user)

        AuditLog.objects.create(
            user=user, action='update', model_name='User',
            object_id=user.id,
            description=f"{user.full_name} changed their password",
            ip_address=request.META.get('REMOTE_ADDR')
        )

        return Response({
            'message': 'Password changed successfully.',
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data,
        }, status=status.HTTP_200_OK)


class IsRoleAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'admin'


class UserListView(generics.ListCreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]
    search_fields = ['email', 'first_name', 'last_name', 'role']
    filterset_fields = ['role', 'is_active']

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return CreateUserSerializer
        return UserSerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsRoleAdmin()]
        return super().get_permissions()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        AuditLog.objects.create(
            user=self.request.user, action='create', model_name='User',
            object_id=user.id, description=f"New user {user.full_name} created by admin",
            ip_address=self.request.META.get('REMOTE_ADDR')
        )
        # Notify all admins except the one performing the action
        from notifications.models import Notification
        role_labels = {
            'admin': 'Admin', 'hod': 'Head of Department',
            'pt_coordinator': 'PT Coordinator',
            'fyp_coordinator': 'Final Year Project Coordinator',
            'academic_officer': 'Academic Officer',
        }
        for admin_user in User.objects.filter(role='admin', is_active=True).exclude(pk=self.request.user.pk):
            Notification.objects.create(
                recipient=admin_user,
                sender=self.request.user,
                title='New User Account Created',
                message=f"{self.request.user.full_name} created a new {role_labels.get(user.role, user.role)} account for {user.full_name} ({user.email}).",
                notification_type='info',
                link='/settings/users',
            )
        response_data = CreateUserSerializer(user).data
        response_data['message'] = 'User created successfully.'
        return Response(response_data, status=status.HTTP_201_CREATED)


class UserDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsRoleAdmin()]
        return super().get_permissions()

    def perform_update(self, serializer):
        old_active = serializer.instance.is_active
        user = serializer.save()
        # Notify user if their account status changed
        if 'is_active' in serializer.validated_data and user.is_active != old_active:
            from notifications.models import Notification
            if user.is_active:
                Notification.objects.create(
                    recipient=user,
                    sender=self.request.user,
                    title='Account Activated',
                    message='Your account has been activated. You can now log in to the system.',
                    notification_type='success',
                )
            else:
                Notification.objects.create(
                    recipient=user,
                    sender=self.request.user,
                    title='Account Deactivated',
                    message='Your account has been deactivated. Please contact an administrator.',
                    notification_type='warning',
                )


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from workflow.models import ActivityRequest
        from expenses.models import Expense
        from activities.models import Activity
        from django.db.models import Sum

        total_budget = Activity.objects.aggregate(total=Sum('allocated_budget'))['total'] or 0
        total_expenses = Expense.objects.aggregate(total=Sum('amount'))['total'] or 0
        remaining = total_budget - total_expenses
        qs = ActivityRequest.objects.all()

        stats = {
            'total_budget': float(total_budget),
            'total_expenses': float(total_expenses),
            'remaining_balance': float(remaining),
            'budget_usage_percent': round((total_expenses / total_budget * 100), 2) if total_budget > 0 else 0,
            'total_activities': Activity.objects.count(),
            'pending_requests': qs.filter(status='submitted').count(),
            'approved_requests': qs.filter(status__in=[
                'payment_request_generated', 'ready_for_payment', 'completed'
            ]).count(),
            'rejected_requests': qs.filter(status__in=[
                'rejected_by_admin', 'rejected_by_hod', 'rejected_by_ermax'
            ]).count(),
            'total_users': User.objects.filter(is_active=True).count(),
        }
        return Response(stats)
