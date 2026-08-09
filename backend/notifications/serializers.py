from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = [
            'id', 'title', 'message', 'notification_type',
            'is_read', 'link', 'read_at', 'created_at', 'sender_name',
        ]
        read_only_fields = ['id', 'created_at', 'read_at']

    def get_sender_name(self, obj):
        return obj.sender.full_name if obj.sender else 'System'
