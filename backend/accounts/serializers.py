from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.conf import settings
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from sbtms.fields import FlexibleImageField
import re
import secrets
import string

User = get_user_model()

SUZA_EMAIL_REGEX = re.compile(r'^[^\s@]+@suza\.ac\.tz$', re.IGNORECASE)
TEXT_ONLY_REGEX = re.compile(r'^[a-zA-Z\s\-\'.]+$')
STRONG_PASSWORD_REGEX = re.compile(
    r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$'
)


def validate_suza_email(value):
    if not SUZA_EMAIL_REGEX.match(value):
        raise serializers.ValidationError(
            'Only SUZA email addresses (@suza.ac.tz) are allowed.'
        )
    return value.lower()


def validate_text_only(value):
    if value and not TEXT_ONLY_REGEX.match(value):
        raise serializers.ValidationError(
            'Please enter valid text only (no numbers or special characters).'
        )
    return value


def validate_strong_password(value):
    validate_password(value)
    if not STRONG_PASSWORD_REGEX.match(value):
        raise serializers.ValidationError(
            'Password must contain uppercase, lowercase, number, and special character.'
        )
    return value


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Enhanced token serializer with better error messages for login"""
    email = serializers.EmailField(write_only=True)
    password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ('email', 'password')
    
    def validate(self, attrs):
        # Get email and password
        email = attrs.get('email')
        password = attrs.get('password')
        
        if not email or not password:
            raise serializers.ValidationError(
                {'non_field_errors': ['Email and password are required.']}
            )
        
        # Check if user exists
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                {'non_field_errors': ['Invalid email or password. Please check your credentials.']}
            )
        
        # Check if user is active
        if not user.is_active:
            raise serializers.ValidationError(
                {'non_field_errors': ['Your account has been deactivated. Please contact an administrator.']}
            )
        
        # Check password
        if not user.check_password(password):
            raise serializers.ValidationError(
                {'non_field_errors': ['Invalid email or password. Please check your credentials.']}
            )
        
        # Get tokens directly
        from rest_framework_simplejwt.tokens import RefreshToken
        refresh = RefreshToken.for_user(user)
        
        data = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': UserSerializer(user).data
        }
        return data


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()

    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'full_name',
                  'role', 'phone', 'department', 'profile_image', 'is_active',
                  'must_change_password', 'force_password_change', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_email(self, value):
        return validate_suza_email(value)

    def validate_first_name(self, value):
        return validate_text_only(value)

    def validate_last_name(self, value):
        return validate_text_only(value)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_strong_password])
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'password', 'password2',
                  'role', 'phone', 'department']

    def validate_email(self, value):
        return validate_suza_email(value)

    def validate_first_name(self, value):
        return validate_text_only(value)

    def validate_last_name(self, value):
        return validate_text_only(value)

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password': 'Passwords do not match.'})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        return user


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, validators=[validate_strong_password])
    new_password2 = serializers.CharField(write_only=True)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password2']:
            raise serializers.ValidationError({'new_password': 'Passwords do not match.'})
        return attrs


class CreateUserSerializer(serializers.ModelSerializer):
    temporary_password = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone', 'department',
            'role', 'temporary_password'
        ]
        read_only_fields = ['id']

    def validate_email(self, value):
        return validate_suza_email(value)

    def validate_first_name(self, value):
        return validate_text_only(value)

    def validate_last_name(self, value):
        return validate_text_only(value)

    @staticmethod
    def generate_temporary_password(length=14):
        alphabet = string.ascii_letters + string.digits + '!@#$%&*()-_=+'
        while True:
            password = ''.join(secrets.choice(alphabet) for _ in range(length))
            if (
                any(c.islower() for c in password)
                and any(c.isupper() for c in password)
                and any(c.isdigit() for c in password)
                and any(c in '!@#$%&*()-_=+' for c in password)
            ):
                return password

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Only include temporary_password if it was just generated
        if not hasattr(instance, '_temp_password'):
            data.pop('temporary_password', None)
        return data

    def create(self, validated_data):
        temporary_password = self.generate_temporary_password()
        user = User.objects.create_user(
            email=validated_data['email'],
            password=temporary_password,
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            phone=validated_data.get('phone'),
            department=validated_data.get('department'),
            role=validated_data.get('role', 'pt_coordinator'),
            must_change_password=True,
        )
        user._temp_password = True
        user.temporary_password = temporary_password
        return user


class ProfileUpdateSerializer(serializers.ModelSerializer):
    profile_image = FlexibleImageField(required=False, allow_null=True)

    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'phone', 'department', 'profile_image']


class AuditLogSerializer(serializers.Serializer):
    id = serializers.IntegerField(read_only=True)
    user = UserSerializer(read_only=True)
    action = serializers.CharField()
    model_name = serializers.CharField()
    object_id = serializers.IntegerField()
    description = serializers.CharField()
    ip_address = serializers.IPAddressField()
    timestamp = serializers.DateTimeField()
