from rest_framework import permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Sum, Count, Q
from django.http import HttpResponse
from activities.models import Activity
from fund_requests.models import FundRequest
from expenses.models import Expense
from accounts.models import User
import io


class IsAdminOrFinance(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['admin', 'finance']


class FinancialSummaryView(APIView):
    permission_classes = [IsAdminOrFinance]

    def get(self, request):
        activities = Activity.objects.all()
        summary = []
        for activity in activities:
            summary.append({
                'id': activity.id,
                'name': activity.name,
                'status': activity.status,
                'allocated_budget': float(activity.allocated_budget),
                'total_expenses': float(activity.total_approved_expenses),
                'remaining_balance': float(activity.remaining_balance),
                'usage_percentage': activity.usage_percentage,
                'is_balance_locked': activity.is_balance_locked,
            })

        totals = {
            'total_allocated': float(Activity.objects.aggregate(t=Sum('allocated_budget'))['t'] or 0),
            'total_expenses': float(Expense.objects.aggregate(t=Sum('amount'))['t'] or 0),
            'total_requests': FundRequest.objects.count(),
            'pending_requests': FundRequest.objects.filter(status='pending').count(),
            'approved_requests': FundRequest.objects.filter(status='approved').count(),
            'rejected_requests': FundRequest.objects.filter(status='rejected').count(),
        }
        return Response({'totals': totals, 'activities': summary})


class MonthlyExpensesView(APIView):
    permission_classes = [IsAdminOrFinance]

    def get(self, request):
        from django.db.models.functions import TruncMonth
        data = (
            Expense.objects
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(total=Sum('amount'), count=Count('id'))
            .order_by('month')
        )
        result = [
            {
                'month': item['month'].strftime('%b %Y'),
                'total': float(item['total']),
                'count': item['count']
            }
            for item in data
        ]
        return Response(result)


class ActivityBudgetChartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        activities = Activity.objects.all()
        data = [
            {
                'name': a.name,
                'allocated': float(a.allocated_budget),
                'used': float(a.total_approved_expenses),
                'remaining': float(a.remaining_balance),
                'status': a.status,
            }
            for a in activities
        ]
        return Response(data)


class ExportPDFView(APIView):
    permission_classes = [IsAdminOrFinance]

    def get(self, request):
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4)
        styles = getSampleStyleSheet()
        elements = []

        elements.append(Paragraph("SUZA Budget Tracking and Management System", styles['Title']))
        elements.append(Paragraph("Financial Summary Report", styles['Heading2']))
        elements.append(Spacer(1, 12))

        data = [['Activity', 'Allocated (TZS)', 'Expenses (TZS)', 'Remaining (TZS)', 'Usage %', 'Status']]
        for activity in Activity.objects.all():
            data.append([
                activity.name,
                f"{activity.allocated_budget:,.2f}",
                f"{activity.total_approved_expenses:,.2f}",
                f"{activity.remaining_balance:,.2f}",
                f"{activity.usage_percentage}%",
                activity.status.title(),
            ])

        table = Table(data, repeatRows=1)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e3a5f')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f0f4f8')]),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
        ]))
        elements.append(table)
        doc.build(elements)

        buffer.seek(0)
        response = HttpResponse(buffer, content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="sbtms_report.pdf"'
        return response


class ExportExcelView(APIView):
    permission_classes = [IsAdminOrFinance]

    def get(self, request):
        import openpyxl
        from openpyxl.styles import Font, PatternFill, Alignment

        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Financial Summary"

        # Header
        headers = ['Activity', 'Status', 'Allocated (TZS)', 'Expenses (TZS)', 'Remaining (TZS)', 'Usage %', 'Locked']
        header_fill = PatternFill(start_color='1e3a5f', end_color='1e3a5f', fill_type='solid')
        header_font = Font(color='FFFFFF', bold=True)

        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col, value=header)
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center')

        for row, activity in enumerate(Activity.objects.all(), 2):
            ws.cell(row=row, column=1, value=activity.name)
            ws.cell(row=row, column=2, value=activity.status.title())
            ws.cell(row=row, column=3, value=float(activity.allocated_budget))
            ws.cell(row=row, column=4, value=float(activity.total_approved_expenses))
            ws.cell(row=row, column=5, value=float(activity.remaining_balance))
            ws.cell(row=row, column=6, value=activity.usage_percentage)
            ws.cell(row=row, column=7, value='Yes' if activity.is_balance_locked else 'No')

        for col in ws.columns:
            ws.column_dimensions[col[0].column_letter].width = 20

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        response = HttpResponse(
            buffer,
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        response['Content-Disposition'] = 'attachment; filename="sbtms_report.xlsx"'
        return response
