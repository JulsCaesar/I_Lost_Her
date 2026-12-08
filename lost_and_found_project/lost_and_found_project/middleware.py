from django.conf import settings
from django.http import HttpResponse


class SimpleCorsMiddleware:
    """Lightweight CORS middleware configured via settings.CORS_ALLOWED_ORIGINS."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        origin = request.headers.get('Origin')
        allowed_origins = getattr(settings, 'CORS_ALLOWED_ORIGINS', [])
        is_allowed = bool(origin and origin in allowed_origins)

        if request.method == 'OPTIONS' and is_allowed:
            response = HttpResponse(status=204)
        else:
            response = self.get_response(request)

        if is_allowed:
            response['Access-Control-Allow-Origin'] = origin
            response['Access-Control-Allow-Credentials'] = 'true'
            response['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
            response['Access-Control-Allow-Headers'] = (
                'Accept, Accept-Language, Content-Language, Content-Type, X-CSRFToken, Authorization'
            )
            vary = response.get('Vary', '')
            if 'Origin' not in vary:
                response['Vary'] = f'{vary}, Origin'.strip(', ')

        return response
