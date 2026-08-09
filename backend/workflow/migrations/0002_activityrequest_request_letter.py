from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('workflow', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='activityrequest',
            name='request_letter',
            field=models.FileField(blank=True, null=True, upload_to='request_letters/'),
        ),
    ]
