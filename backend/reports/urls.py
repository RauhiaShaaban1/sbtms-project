from django.urls import path
from .views import (
    FinancialSummaryView, MonthlyExpensesView,
    ActivityBudgetChartView, ExportPDFView, ExportExcelView
)

urlpatterns = [
    path('summary/', FinancialSummaryView.as_view(), name='financial_summary'),
    path('monthly/', MonthlyExpensesView.as_view(), name='monthly_expenses'),
    path('budget-chart/', ActivityBudgetChartView.as_view(), name='budget_chart'),
    path('export/pdf/', ExportPDFView.as_view(), name='export_pdf'),
    path('export/excel/', ExportExcelView.as_view(), name='export_excel'),
]
