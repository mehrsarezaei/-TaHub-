from django.db import migrations


def create_default_settings(apps, schema_editor):
    StudentNumberSettings = apps.get_model(
        "accounts",
        "StudentNumberSettings",
    )

    StudentNumberSettings.objects.using(
        schema_editor.connection.alias
    ).get_or_create(
        pk=1,
        defaults={
            "digits": 11,
            "min_year": 397,
            "max_year": 410,
        },
    )


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            create_default_settings,
            migrations.RunPython.noop,
        ),
    ]