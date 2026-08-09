from django.urls import path
from .views import (
    NotificationListView, MarkNotificationReadView, MarkAllReadView,
    UnreadCountView, DeleteNotificationView, DeleteAllReadView,
)

urlpatterns = [
    path('', NotificationListView.as_view(), name='notification_list'),
    path('<int:pk>/read/', MarkNotificationReadView.as_view(), name='mark_read'),
    path('<int:pk>/delete/', DeleteNotificationView.as_view(), name='delete_notification'),
    path('read-all/', MarkAllReadView.as_view(), name='mark_all_read'),
    path('delete-read/', DeleteAllReadView.as_view(), name='delete_all_read'),
    path('unread-count/', UnreadCountView.as_view(), name='unread_count'),
]
