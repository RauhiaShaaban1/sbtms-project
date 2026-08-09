from rest_framework import serializers


class FlexibleFileField(serializers.FileField):
    """
    FileField that gracefully handles non-file inputs (empty strings, 'null', 'undefined',
    or existing file URL strings) without raising:
    'The submitted data was not a file. Check the encoding type on the form.'
    """
    def to_internal_value(self, data):
        if isinstance(data, str):
            data_str = data.strip()
            if not data_str or data_str.lower() in ('null', 'undefined'):
                return None
            if data_str.startswith(('http://', 'https://', '/media/')):
                raise serializers.SkipField()
        return super().to_internal_value(data)


class FlexibleImageField(serializers.ImageField):
    """
    ImageField that gracefully handles non-file inputs (empty strings, 'null', 'undefined',
    or existing image URL strings) without raising:
    'The submitted data was not a file. Check the encoding type on the form.'
    """
    def to_internal_value(self, data):
        if isinstance(data, str):
            data_str = data.strip()
            if not data_str or data_str.lower() in ('null', 'undefined'):
                return None
            if data_str.startswith(('http://', 'https://', '/media/')):
                raise serializers.SkipField()
        return super().to_internal_value(data)
