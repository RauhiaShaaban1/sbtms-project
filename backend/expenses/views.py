from rest_framework import generics, permissions
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from .models import Expense
from .serializers import ExpenseSerializer


class ExpenseListView(generics.ListAPIView):
    serializer_class = ExpenseSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['activity']
    search_fields = ['description', 'activity__name']
    ordering_fields = ['created_at', 'amount']

    def get_queryset(self):
        return Expense.objects.all().select_related('activity', 'approved_by', 'fund_request')


class ExpenseDetailView(generics.RetrieveAPIView):
    queryset = Expense.objects.all()
    serializer_class = ExpenseSerializer
    permission_classes = [permissions.IsAuthenticated]
