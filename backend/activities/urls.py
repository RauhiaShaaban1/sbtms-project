from django.urls import path
from .views import ActivityListCreateView, ActivityDetailView, ActivityLockView, ActivityReviewView

urlpatterns = [
    path('', ActivityListCreateView.as_view(), name='activity_list'),
    path('<int:pk>/', ActivityDetailView.as_view(), name='activity_detail'),
    path('<int:pk>/lock/', ActivityLockView.as_view(), name='activity_lock'),
    path('<int:pk>/review/', ActivityReviewView.as_view(), name='activity_review'),
]
