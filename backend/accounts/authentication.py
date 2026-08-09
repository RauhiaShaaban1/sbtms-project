from django.core.exceptions import PermissionDenied
from rest_framework_simplejwt.authentication import JWTAuthentication


class PasswordChangeJWTAuthentication(JWTAuthentication):
    allowed_paths = (
        '/api/auth/change-password/',
        '/api/auth/logout/',
        '/api/auth/profile/',
        '/api/auth/login/',
        '/api/auth/token/refresh/',
    )

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None

        user, token = result
        if (
            user.is_authenticated
            and getattr(user, 'must_change_password', False)
            and request.path not in self.allowed_paths
        ):
            raise PermissionDenied('You must change your temporary password before using the system.')
        return user, token
