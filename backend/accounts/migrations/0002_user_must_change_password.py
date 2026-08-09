from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='must_change_password',
            field=models.BooleanField(default=False),
        ),
        migrations.AlterField(
            model_name='user',
            name='must_change_password',
            field=models.BooleanField(default=True),
        ),
        migrations.AlterField(
            model_name='auditlog',
            name='action',
            field=models.CharField(
                choices=[
                    ('create', 'Create'),
                    ('update', 'Update'),
                    ('delete', 'Delete'),
                    ('submit', 'Submit'),
                    ('approve', 'Approve'),
                    ('reject', 'Reject'),
                    ('return', 'Return'),
                    ('login', 'Login'),
                    ('logout', 'Logout'),
                ],
                max_length=20,
            ),
        ),
    ]
