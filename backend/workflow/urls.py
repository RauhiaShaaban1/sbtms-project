from django.urls import path
from .views import (
    ActivityRequestListCreateView, ActivityRequestDetailView,
    SubmitRequestView,
    AdminReviewView, AdminSubmitToERMAXView, AdminERMAXResponseView, AdminGeneratePaymentView,
    HODReviewView,
    AdminReviewHistoryView, HODReviewHistoryView, ERMAXHistoryView,
    ApplicantDashboardView, HODDashboardView, AdminWorkflowDashboardView,
)

urlpatterns = [
    # Activity Requests
    path('requests/', ActivityRequestListCreateView.as_view(), name='workflow-request-list'),
    path('requests/<int:pk>/', ActivityRequestDetailView.as_view(), name='workflow-request-detail'),
    path('requests/<int:pk>/submit/', SubmitRequestView.as_view(), name='workflow-request-submit'),

    # Admin workflow actions
    path('requests/<int:pk>/admin-review/', AdminReviewView.as_view(), name='workflow-admin-review'),
    path('requests/<int:pk>/submit-to-ermax/', AdminSubmitToERMAXView.as_view(), name='workflow-ermax-submit'),
    path('requests/<int:pk>/ermax-response/', AdminERMAXResponseView.as_view(), name='workflow-ermax-response'),
    path('requests/<int:pk>/generate-payment/', AdminGeneratePaymentView.as_view(), name='workflow-payment-generate'),

    # HOD action
    path('requests/<int:pk>/hod-review/', HODReviewView.as_view(), name='workflow-hod-review'),

    # History / audit
    path('requests/<int:pk>/admin-history/', AdminReviewHistoryView.as_view(), name='workflow-admin-history'),
    path('requests/<int:pk>/hod-history/', HODReviewHistoryView.as_view(), name='workflow-hod-history'),
    path('requests/<int:pk>/ermax-history/', ERMAXHistoryView.as_view(), name='workflow-ermax-history'),

    # Dashboard stats
    path('dashboard/applicant/', ApplicantDashboardView.as_view(), name='workflow-applicant-dash'),
    path('dashboard/hod/', HODDashboardView.as_view(), name='workflow-hod-dash'),
    path('dashboard/admin/', AdminWorkflowDashboardView.as_view(), name='workflow-admin-dash'),
]
