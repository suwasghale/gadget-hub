from django.conf import settings
from django.db.models import Q
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.contrib.auth import authenticate, login, logout, get_user_model
from django.contrib.auth.tokens import default_token_generator

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken, BlacklistedToken

from apps.users.api.serializers import RegisterSerializer, LoginSerializer
from apps.users.utils.email import send_verification_email
from apps.users.utils.audit import log_user_activity

User = get_user_model()
token_generator = default_token_generator


def build_verification_url(uid: str, token: str) -> str:
    """Link to the frontend page that confirms the email through this API."""
    return f"{settings.FRONTEND_URL.rstrip('/')}/verify-email?uid={uid}&token={token}"


class AuthViewSet(viewsets.GenericViewSet):
    """
    Authentication endpoints:
    - register
    - verify email
    - resend verification
    - login
    - logout / logout-all
    """

    throttle_classes = [ScopedRateThrottle]
    permission_classes = [AllowAny]

    throttle_scopes = {
        "login": "login",
        "register": "register",
        "verify_email": "email_verify",
        "resend_verification": "email_verify",
        "logout": "logout",
        "logout_all": "logout_all",
    }

    def get_throttles(self):
        if self.action in self.throttle_scopes:
            throttle = ScopedRateThrottle()
            throttle.scope = self.throttle_scopes[self.action]
            return [throttle]
        return super().get_throttles()

    # ---------- Register ----------
    @action(detail=False, methods=["post"])
    def register(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = token_generator.make_token(user)

        verification_url = build_verification_url(uid, token)
        send_verification_email(user.email, user.username, verification_url)
        log_user_activity(user, "register", request=request)

        return Response(
            {"status": "success", "message": "User registered. Verify email."},
            status=status.HTTP_201_CREATED,
        )

    # ---------- Verify email ----------
    @action(detail=False, methods=["get"], url_path="verify-email")
    def verify_email(self, request):
        uid = request.query_params.get("uid")
        token = request.query_params.get("token")

        if not uid or not token:
            return Response({"message": "uid and token required"}, status=400)

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id)
        except Exception:
            return Response({"message": "Invalid uid"}, status=400)

        if token_generator.check_token(user, token):
            user.is_email_verified = True
            user.save(update_fields=["is_email_verified"])
            log_user_activity(user, "verify_email", request=request)
            return Response({"message": "Email verified"})

        return Response({"message": "Invalid or expired token"}, status=400)

    # ---------- Resend verification ----------
    @action(detail=False, methods=["post"], url_path="resend-verification")
    def resend_verification(self, request):
        email = request.data.get("email")
        if not email:
            return Response({"message": "Email required"}, status=400)

        try:
            user = User.objects.get(email__iexact=email)
            if user.is_email_verified:
                return Response({"message": "Already verified"})

            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = token_generator.make_token(user)
            verification_url = build_verification_url(uid, token)
            send_verification_email(user.email, user.username, verification_url)
            log_user_activity(user, "resend_verification", request=request)
        except User.DoesNotExist:
            pass

        return Response({"message": "If email exists, verification sent"})

    # ---------- Login ----------
    @action(detail=False, methods=["post"])
    def login(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        identifier = serializer.validated_data["identifier"]
        password = serializer.validated_data["password"]

        # A locked account cannot sign in until the lock expires.
        candidate = User.objects.filter(
            Q(username__iexact=identifier) | Q(email__iexact=identifier)
        ).first()
        if candidate and candidate.is_locked:
            if candidate.lock_expires_at and candidate.lock_expires_at <= timezone.now():
                candidate.is_locked = False
                candidate.failed_login_attempts = 0
                candidate.lock_expires_at = None
                candidate.save(update_fields=["is_locked", "failed_login_attempts", "lock_expires_at"])
            else:
                return Response(
                    {"message": "Account locked after too many failed attempts. Try again later."},
                    status=403,
                )

        user = authenticate(request, username=identifier, password=password)

        if not user:
            return Response({"message": "Invalid credentials"}, status=401)

        if not user.is_active or not user.is_email_verified:
            return Response({"message": "Account inactive or unverified"}, status=403)

        if user.failed_login_attempts:
            user.failed_login_attempts = 0
            user.save(update_fields=["failed_login_attempts"])

        login(request, user)
        refresh = RefreshToken.for_user(user)
        user.last_login = timezone.now()
        user.save(update_fields=["last_login"])

        log_user_activity(user, "login", request=request)

        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
        })

    # ---------- Logout ----------
    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def logout(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            return Response({"message": "Refresh token required"}, status=400)

        try:
            RefreshToken(refresh).blacklist()
        except TokenError:
            # Already blacklisted, expired or malformed: the session is over
            # either way, so logging out still succeeds.
            pass
        user = request.user  # logout() below replaces it with AnonymousUser
        logout(request)
        log_user_activity(user, "logout", request=request)

        return Response({"message": "Logged out"})

    # ---------- Logout all ----------
    @action(detail=False, methods=["post"], url_path="logout-all", permission_classes=[IsAuthenticated])
    def logout_all(self, request):
        for token in OutstandingToken.objects.filter(user=request.user):
            BlacklistedToken.objects.get_or_create(token=token)

        user = request.user  # logout() below replaces it with AnonymousUser
        logout(request)
        log_user_activity(user, "logout_all", request=request)
        return Response({"message": "Logged out everywhere"})
