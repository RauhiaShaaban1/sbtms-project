from django.urls import path
from .views import ExpenseListView, ExpenseDetailView

urlpatterns = [
    path('', ExpenseListView.as_view(), name='expense_list'),
    path('<int:pk>/', ExpenseDetailView.as_view(), name='expense_detail'),
]
