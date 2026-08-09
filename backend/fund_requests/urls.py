from django.urls import path
from .views import FundRequestListCreateView, FundRequestDetailView, ReviewFundRequestView, PendingRequestsView

urlpatterns = [
    path('', FundRequestListCreateView.as_view(), name='request_list'),
    path('<int:pk>/', FundRequestDetailView.as_view(), name='request_detail'),
    path('<int:pk>/review/', ReviewFundRequestView.as_view(), name='request_review'),
    path('pending/', PendingRequestsView.as_view(), name='pending_requests'),
]
