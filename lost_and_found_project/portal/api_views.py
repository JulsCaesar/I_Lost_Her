from collections import defaultdict
from datetime import timedelta
from functools import wraps
import io
import json

from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db.models import Count, Q
from django.http import JsonResponse, QueryDict
from django.http.multipartparser import MultiPartParser
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .forms import ClaimProcessingForm, ItemIntakeForm
from .models import Item


def _json_error(detail, status=400, errors=None):
    payload = {'detail': detail}
    if errors:
        payload['errors'] = errors
    return JsonResponse(payload, status=status)


def _form_errors_to_dict(form):
    return {
        field: [str(err) for err in msgs]
        for field, msgs in form.errors.items()
    }


def _parse_json_body(request):
    if not request.body:
        return {}
    try:
        data = json.loads(request.body.decode('utf-8'))
    except (UnicodeDecodeError, json.JSONDecodeError):
        return None
    return data if isinstance(data, dict) else None


def _parse_multipart_or_json(request):
    content_type = request.content_type or ''
    if content_type.startswith('application/json'):
        parsed = _parse_json_body(request)
        if parsed is None:
            return None, None, 'Invalid JSON payload.'
        return parsed, {}, None

    if content_type.startswith('multipart/form-data'):
        if request.method == 'POST':
            return request.POST, request.FILES, None
        parser = MultiPartParser(
            request.META,
            io.BytesIO(request.body),
            request.upload_handlers,
            request.encoding,
        )
        post_data, files_data = parser.parse()
        return post_data, files_data, None

    if request.method == 'POST':
        return request.POST, request.FILES, None

    return QueryDict(request.body), {}, None


def _to_bool(value, default=False):
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in {'1', 'true', 'yes', 'on'}


def _require_auth(view_func):
    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return _json_error('Authentication required.', status=401)
        return view_func(request, *args, **kwargs)

    return wrapped


def _require_staff(view_func):
    @wraps(view_func)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return _json_error('Authentication required.', status=401)
        if not (request.user.is_staff or request.user.is_superuser):
            return _json_error('Staff privileges are required for this action.', status=403)
        return view_func(request, *args, **kwargs)

    return wrapped


def _serialize_user(user):
    full_name = f'{user.first_name} {user.last_name}'.strip()
    return {
        'id': user.pk,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'full_name': full_name or user.username,
        'is_staff': user.is_staff,
        'is_superuser': user.is_superuser,
        'is_active': user.is_active,
        'role': 'Administrator' if user.is_superuser else ('Staff' if user.is_staff else 'Member'),
        'date_joined': user.date_joined.isoformat() if user.date_joined else None,
        'last_login': user.last_login.isoformat() if user.last_login else None,
    }


def _file_url(field, request):
    if not field:
        return None
    try:
        return request.build_absolute_uri(field.url)
    except ValueError:
        return None


def _serialize_item(item, request):
    return {
        'id': item.pk,
        'finder_name': item.finder_name,
        'department': item.department,
        'year_section': item.year_section,
        'item_name': item.item_name,
        'item_description': item.item_description,
        'location_found': item.location_found,
        'date_received': item.date_received.isoformat() if item.date_received else None,
        'consent_given': item.consent_given,
        'finder_photo': _file_url(item.finder_photo, request),
        'status': item.status,
        'claimant_name': item.claimant_name or '',
        'claimant_id_number': item.claimant_id_number or '',
        'claimant_year_section': item.claimant_year_section or '',
        'claimant_department': item.claimant_department or '',
        'claimant_photo': _file_url(item.claimant_photo, request),
        'claimant_description': item.claimant_description or '',
        'ownership_verified': item.ownership_verified,
        'date_claimed': item.date_claimed.isoformat() if item.date_claimed else None,
    }


@require_GET
@ensure_csrf_cookie
def api_csrf(request):
    return JsonResponse({'csrfToken': get_token(request)})


@require_POST
def api_login(request):
    data = _parse_json_body(request)
    if data is None:
        return _json_error('Invalid JSON payload.', status=400)

    username = str(data.get('username', '')).strip()
    password = str(data.get('password', ''))
    if not username or not password:
        return _json_error(
            'Username and password are required.',
            status=400,
            errors={
                **({'username': ['Username is required.']} if not username else {}),
                **({'password': ['Password is required.']} if not password else {}),
            },
        )

    user = authenticate(request, username=username, password=password)
    if user is None:
        return _json_error('Invalid username or password.', status=401)
    if not user.is_active:
        return _json_error('This account has been deactivated.', status=403)

    login(request, user)
    return JsonResponse({
        'user': _serialize_user(user),
        'csrfToken': get_token(request),
        'message': 'Signed in successfully.',
    })


@require_POST
def api_register(request):
    data = _parse_json_body(request)
    if data is None:
        return _json_error('Invalid JSON payload.', status=400)

    username = str(data.get('username', '')).strip()
    email = str(data.get('email', '')).strip()
    first_name = str(data.get('first_name', '')).strip()
    last_name = str(data.get('last_name', '')).strip()
    password = str(data.get('password', ''))
    confirm_password = str(data.get('confirm_password', ''))

    errors = {}
    if not username:
        errors['username'] = ['Username is required.']
    elif User.objects.filter(username__iexact=username).exists():
        errors['username'] = ['A user with this username already exists.']

    if email and User.objects.filter(email__iexact=email).exists():
        errors['email'] = ['A user with this email already exists.']

    if not password:
        errors['password'] = ['Password is required.']
    elif confirm_password and password != confirm_password:
        errors['confirm_password'] = ['Passwords do not match.']

    if not errors:
        candidate = User(
            username=username,
            email=email,
            first_name=first_name,
            last_name=last_name,
        )
        try:
            validate_password(password, user=candidate)
        except ValidationError as exc:
            errors['password'] = list(exc.messages)

    if errors:
        return _json_error('Registration validation failed.', status=400, errors=errors)

    user = User.objects.create_user(
        username=username,
        email=email,
        first_name=first_name,
        last_name=last_name,
        password=password,
    )
    login(request, user)
    return JsonResponse(
        {
            'user': _serialize_user(user),
            'csrfToken': get_token(request),
            'message': 'Account created successfully.',
        },
        status=201,
    )


@require_POST
def api_logout(request):
    logout(request)
    return JsonResponse({
        'detail': 'Logged out successfully.',
        'csrfToken': get_token(request),
    })


@_require_auth
@require_http_methods(['GET', 'PATCH'])
def api_me(request):
    user = request.user
    if request.method == 'GET':
        return JsonResponse({'user': _serialize_user(user)})

    data = _parse_json_body(request)
    if data is None:
        return _json_error('Invalid JSON payload.', status=400)

    errors = {}
    if 'email' in data:
        email = str(data.get('email', '')).strip()
        if email and User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
            errors['email'] = ['This email address is already in use.']
        else:
            user.email = email

    if 'first_name' in data:
        user.first_name = str(data.get('first_name', '')).strip()
    if 'last_name' in data:
        user.last_name = str(data.get('last_name', '')).strip()

    new_password = data.get('new_password')
    if new_password:
        current_password = str(data.get('current_password', ''))
        if not current_password or not user.check_password(current_password):
            errors['current_password'] = ['Current password is incorrect.']
        else:
            try:
                validate_password(str(new_password), user=user)
            except ValidationError as exc:
                errors['new_password'] = list(exc.messages)

    if errors:
        return _json_error('Profile update failed.', status=400, errors=errors)

    if new_password:
        user.set_password(str(new_password))
    user.save()
    if new_password:
        update_session_auth_hash(request, user)

    return JsonResponse({
        'user': _serialize_user(user),
        'message': 'Profile updated successfully.',
    })


@_require_staff
@require_http_methods(['GET', 'POST'])
def api_users(request):
    if request.method == 'GET':
        search = request.GET.get('q', '').strip()
        users = User.objects.all().order_by('-is_superuser', '-is_staff', 'username')
        if search:
            users = users.filter(
                Q(username__icontains=search)
                | Q(email__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
            )
        return JsonResponse({'users': [_serialize_user(u) for u in users]})

    data = _parse_json_body(request)
    if data is None:
        return _json_error('Invalid JSON payload.', status=400)

    username = str(data.get('username', '')).strip()
    email = str(data.get('email', '')).strip()
    first_name = str(data.get('first_name', '')).strip()
    last_name = str(data.get('last_name', '')).strip()
    password = str(data.get('password', ''))
    is_staff = _to_bool(data.get('is_staff'), default=False)
    is_active = _to_bool(data.get('is_active'), default=True)

    errors = {}
    if not username:
        errors['username'] = ['Username is required.']
    elif User.objects.filter(username__iexact=username).exists():
        errors['username'] = ['A user with this username already exists.']

    if email and User.objects.filter(email__iexact=email).exists():
        errors['email'] = ['A user with this email already exists.']

    if not password:
        errors['password'] = ['Password is required.']
    else:
        candidate = User(username=username, email=email, first_name=first_name, last_name=last_name)
        try:
            validate_password(password, user=candidate)
        except ValidationError as exc:
            errors['password'] = list(exc.messages)

    if errors:
        return _json_error('Unable to create user.', status=400, errors=errors)

    new_user = User.objects.create_user(
        username=username,
        email=email,
        first_name=first_name,
        last_name=last_name,
        password=password,
        is_staff=is_staff,
        is_active=is_active,
    )
    return JsonResponse(
        {'user': _serialize_user(new_user), 'message': 'User created successfully.'},
        status=201,
    )


@_require_staff
@require_http_methods(['PATCH', 'DELETE'])
def api_user_detail(request, user_id):
    target = get_object_or_404(User, pk=user_id)

    if request.method == 'DELETE':
        if target.pk == request.user.pk:
            return _json_error('You cannot delete your own active account.', status=400)
        if target.is_superuser and not request.user.is_superuser:
            return _json_error('Only superusers can delete another administrator.', status=403)
        target.delete()
        return JsonResponse({'detail': 'User deleted successfully.'})

    data = _parse_json_body(request)
    if data is None:
        return _json_error('Invalid JSON payload.', status=400)

    if target.is_superuser and not request.user.is_superuser:
        return _json_error('Only superusers can modify an administrator account.', status=403)

    errors = {}
    if 'email' in data:
        email = str(data.get('email', '')).strip()
        if email and User.objects.filter(email__iexact=email).exclude(pk=target.pk).exists():
            errors['email'] = ['This email address is already in use.']
        else:
            target.email = email

    if 'first_name' in data:
        target.first_name = str(data.get('first_name', '')).strip()
    if 'last_name' in data:
        target.last_name = str(data.get('last_name', '')).strip()

    if 'is_staff' in data:
        new_staff = _to_bool(data.get('is_staff'), default=target.is_staff)
        if target.pk == request.user.pk and not new_staff and not target.is_superuser:
            errors['is_staff'] = ['You cannot remove your own staff privileges.']
        else:
            target.is_staff = new_staff

    if 'is_active' in data:
        new_active = _to_bool(data.get('is_active'), default=target.is_active)
        if target.pk == request.user.pk and not new_active:
            errors['is_active'] = ['You cannot deactivate your own account.']
        else:
            target.is_active = new_active

    password = data.get('password')
    if password:
        try:
            validate_password(str(password), user=target)
        except ValidationError as exc:
            errors['password'] = list(exc.messages)

    if errors:
        return _json_error('Unable to update user.', status=400, errors=errors)

    if password:
        target.set_password(str(password))
    target.save()
    if target.pk == request.user.pk and password:
        update_session_auth_hash(request, target)

    return JsonResponse({
        'user': _serialize_user(target),
        'message': 'User updated successfully.',
    })


@_require_auth
@require_http_methods(['GET', 'POST'])
def api_items(request):
    if request.method == 'GET':
        all_items = Item.objects.all()
        items = all_items

        status = request.GET.get('status', '').strip()
        department = request.GET.get('department', '').strip()
        location = request.GET.get('location', '').strip()
        sort = request.GET.get('sort', 'date_desc').strip()
        search = request.GET.get('q', '').strip()

        if status:
            items = items.filter(status=status)
        if department:
            items = items.filter(department__iexact=department)
        if location:
            items = items.filter(location_found__iexact=location)
        if search:
            items = items.filter(
                Q(item_name__icontains=search)
                | Q(item_description__icontains=search)
                | Q(finder_name__icontains=search)
                | Q(claimant_name__icontains=search)
                | Q(claimant_id_number__icontains=search)
                | Q(location_found__icontains=search)
                | Q(department__icontains=search)
            )

        sort_options = {
            'date_desc': '-date_received',
            'date_asc': 'date_received',
            'location_asc': 'location_found',
            'location_desc': '-location_found',
            'department_asc': 'department',
            'department_desc': '-department',
            'name_asc': 'item_name',
            'name_desc': '-item_name',
        }
        items = items.order_by(sort_options.get(sort, '-date_received'), '-pk')

        departments = sorted(
            {
                dept.strip()
                for dept in all_items.values_list('department', flat=True)
                if dept and dept.strip()
            },
            key=str.lower,
        )
        locations = sorted(
            {
                loc.strip()
                for loc in all_items.values_list('location_found', flat=True)
                if loc and loc.strip()
            },
            key=str.lower,
        )

        total_count = all_items.count()
        claimed_count = all_items.filter(status='Claimed').count()
        unclaimed_count = total_count - claimed_count

        return JsonResponse({
            'items': [_serialize_item(item, request) for item in items],
            'departments': departments,
            'locations': locations,
            'status_choices': [choice[0] for choice in Item.STATUS_CHOICES],
            'counts': {
                'total': total_count,
                'unclaimed': unclaimed_count,
                'claimed': claimed_count,
            },
        })

    data, files, parse_error = _parse_multipart_or_json(request)
    if parse_error:
        return _json_error(parse_error, status=400)

    form_data = data.copy() if hasattr(data, 'copy') else dict(data)
    if not form_data.get('date_received'):
        form_data['date_received'] = timezone.localdate().isoformat()

    form = ItemIntakeForm(form_data, files)
    if form.is_valid():
        item = form.save()
        return JsonResponse(
            {
                'item': _serialize_item(item, request),
                'message': 'Lost item added successfully.',
            },
            status=201,
        )

    return _json_error(
        'Please correct the highlighted fields.',
        status=400,
        errors=_form_errors_to_dict(form),
    )


@_require_auth
@require_http_methods(['GET', 'PATCH', 'DELETE'])
def api_item_detail(request, item_id):
    item = get_object_or_404(Item, pk=item_id)

    if request.method == 'GET':
        return JsonResponse({'item': _serialize_item(item, request)})

    if request.method == 'DELETE':
        item.delete()
        return JsonResponse({'detail': 'Item deleted successfully.'})

    data, files, parse_error = _parse_multipart_or_json(request)
    if parse_error:
        return _json_error(parse_error, status=400)

    merged_data = {
        'finder_name': item.finder_name,
        'department': item.department,
        'year_section': item.year_section,
        'item_name': item.item_name,
        'item_description': item.item_description,
        'location_found': item.location_found,
        'date_received': item.date_received.isoformat() if item.date_received else timezone.localdate().isoformat(),
        'consent_given': item.consent_given,
    }
    for key in merged_data:
        if key in data:
            merged_data[key] = _to_bool(data.get(key)) if key == 'consent_given' else data.get(key)

    clear_photo = _to_bool(data.get('clear_finder_photo'), default=False)
    form = ItemIntakeForm(merged_data, files, instance=item)
    if form.is_valid():
        updated = form.save(commit=False)
        if clear_photo and 'finder_photo' not in files:
            updated.finder_photo = None
        updated.save()
        return JsonResponse({
            'item': _serialize_item(updated, request),
            'message': 'Item record updated successfully.',
        })

    return _json_error(
        'Please correct the highlighted fields.',
        status=400,
        errors=_form_errors_to_dict(form),
    )


@_require_auth
@require_POST
def api_process_claim(request, item_id):
    item = get_object_or_404(Item, pk=item_id)
    data, files, parse_error = _parse_multipart_or_json(request)
    if parse_error:
        return _json_error(parse_error, status=400)

    form_data = {
        'claimant_name': item.claimant_name or '',
        'claimant_id_number': item.claimant_id_number or '',
        'claimant_year_section': item.claimant_year_section or '',
        'claimant_department': item.claimant_department or '',
        'claimant_description': item.claimant_description or '',
        'status': item.status,
        'ownership_verified': item.ownership_verified,
    }
    for key in form_data:
        if key in data:
            form_data[key] = _to_bool(data.get(key)) if key == 'ownership_verified' else data.get(key)

    clear_photo = _to_bool(data.get('clear_claimant_photo'), default=False)
    form = ClaimProcessingForm(form_data, files, instance=item)
    if form.is_valid():
        updated = form.save(commit=False)
        if clear_photo and 'claimant_photo' not in files:
            updated.claimant_photo = None
        updated.date_claimed = timezone.localdate() if updated.status == 'Claimed' else None
        updated.save()
        return JsonResponse({
            'item': _serialize_item(updated, request),
            'message': 'Claim record updated.',
        })

    return _json_error(
        'Claim verification failed.',
        status=400,
        errors=_form_errors_to_dict(form),
    )


@_require_auth
@require_GET
def api_analytics(request):
    items = list(Item.objects.all().order_by('-date_received', '-pk'))
    total = len(items)
    claimed_items = [item for item in items if item.status == 'Claimed']
    unclaimed_items = [item for item in items if item.status == 'Unclaimed']

    claimed_count = len(claimed_items)
    unclaimed_count = len(unclaimed_items)
    claim_rate = round((claimed_count / total) * 100, 1) if total else 0.0
    verified_claims = sum(1 for item in items if item.ownership_verified)
    consent_count = sum(1 for item in items if item.consent_given)
    consent_rate = round((consent_count / total) * 100, 1) if total else 0.0
    with_photos = sum(1 for item in items if bool(item.finder_photo))

    turnaround_days = [
        max((item.date_claimed - item.date_received).days, 0)
        for item in claimed_items
        if item.date_claimed and item.date_received
    ]
    avg_days_to_claim = (
        round(sum(turnaround_days) / len(turnaround_days), 1) if turnaround_days else None
    )

    dept_stats = defaultdict(lambda: {'department': '', 'total': 0, 'unclaimed': 0, 'claimed': 0})
    loc_stats = defaultdict(lambda: {'location': '', 'total': 0, 'unclaimed': 0, 'claimed': 0})
    monthly_stats = defaultdict(lambda: {'month': '', 'received': 0, 'claimed': 0})

    for item in items:
        dept_label = (item.department or 'Unspecified').strip()
        dept_key = dept_label.lower()
        if not dept_stats[dept_key]['department']:
            dept_stats[dept_key]['department'] = dept_label
        dept_stats[dept_key]['total'] += 1
        if item.status == 'Claimed':
            dept_stats[dept_key]['claimed'] += 1
        else:
            dept_stats[dept_key]['unclaimed'] += 1

        loc_label = (item.location_found or 'Unspecified').strip()
        loc_key = loc_label.lower()
        if not loc_stats[loc_key]['location']:
            loc_stats[loc_key]['location'] = loc_label
        loc_stats[loc_key]['total'] += 1
        if item.status == 'Claimed':
            loc_stats[loc_key]['claimed'] += 1
        else:
            loc_stats[loc_key]['unclaimed'] += 1

        if item.date_received:
            rec_month = item.date_received.strftime('%Y-%m')
            monthly_stats[rec_month]['month'] = rec_month
            monthly_stats[rec_month]['received'] += 1
        if item.date_claimed:
            claim_month = item.date_claimed.strftime('%Y-%m')
            monthly_stats[claim_month]['month'] = claim_month
            monthly_stats[claim_month]['claimed'] += 1

    by_department = sorted(dept_stats.values(), key=lambda row: (-row['total'], row['department']))
    by_location = sorted(loc_stats.values(), key=lambda row: (-row['total'], row['location']))
    monthly_trend = sorted(monthly_stats.values(), key=lambda row: row['month'])

    recent_activity = [_serialize_item(item, request) for item in items[:8]]

    return JsonResponse({
        'summary': {
            'total_items': total,
            'unclaimed_items': unclaimed_count,
            'claimed_items': claimed_count,
            'claim_rate': claim_rate,
            'verified_claims': verified_claims,
            'consent_rate': consent_rate,
            'items_with_photos': with_photos,
            'avg_days_to_claim': avg_days_to_claim,
        },
        'by_department': by_department,
        'by_location': by_location,
        'monthly_trend': monthly_trend,
        'recent_activity': recent_activity,
    })


@_require_auth
@require_GET
def api_notifications(request):
    today = timezone.localdate()
    stale_cutoff = today - timedelta(days=7)

    items = Item.objects.all().order_by('-date_received', '-pk')
    notifications = []

    for item in items:
        if item.status == 'Unclaimed':
            is_stale = bool(item.date_received and item.date_received <= stale_cutoff)
            days_open = (today - item.date_received).days if item.date_received else 0
            notifications.append({
                'id': f'unclaimed-{item.pk}',
                'item_id': item.pk,
                'item_name': item.item_name,
                'type': 'overdue' if is_stale else 'intake',
                'title': (
                    f'Pending pickup ({days_open}d): {item.item_name}'
                    if is_stale
                    else f'New lost item logged: {item.item_name}'
                ),
                'description': f'Found at {item.location_found} by {item.finder_name} ({item.department}).',
                'date': item.date_received.isoformat() if item.date_received else None,
                'status': item.status,
            })
        else:
            notifications.append({
                'id': f'claimed-{item.pk}',
                'item_id': item.pk,
                'item_name': item.item_name,
                'type': 'claimed',
                'title': f'Claim verified: {item.item_name}',
                'description': (
                    f'Claimed by {item.claimant_name or "Claimant"}'
                    f'{f" (ID {item.claimant_id_number})" if item.claimant_id_number else ""}.'
                ),
                'date': (item.date_claimed or item.date_received).isoformat()
                if (item.date_claimed or item.date_received)
                else None,
                'status': item.status,
            })

    return JsonResponse({
        'notifications': notifications[:25],
        'unread_count': sum(1 for n in notifications if n['type'] in {'overdue', 'intake'}),
    })
