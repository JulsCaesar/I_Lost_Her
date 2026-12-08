import django.utils.timezone
from django.db import migrations, models


def backfill_item_names(apps, schema_editor):
    Item = apps.get_model('portal', 'Item')
    database = schema_editor.connection.alias
    for item in Item.objects.using(database).all().iterator():
        item.item_name = item.item_description[:150] or 'Unnamed item'
        item.save(using=database, update_fields=['item_name'])

class Migration(migrations.Migration):

    dependencies = [
        ('portal', '0002_item_claimant_department_item_claimant_description_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='item',
            name='item_name',
            field=models.CharField(blank=True, max_length=150),
        ),
        migrations.AlterField(
            model_name='item',
            name='date_received',
            field=models.DateField(default=django.utils.timezone.localdate),
        ),
        migrations.RunPython(backfill_item_names, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='item',
            name='item_name',
            field=models.CharField(max_length=150),
        ),
    ]
