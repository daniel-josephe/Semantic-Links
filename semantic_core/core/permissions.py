from rest_framework import permissions


def is_teacher(user):
    return bool(
        user and user.is_authenticated and user.is_active
        and hasattr(user, 'profile')
        and user.profile.role == 'teacher'
        and user.profile.teacher_approved
    )

class IsTeacher(permissions.BasePermission):
    """Require a teacher role verified by an administrator."""

    def has_permission(self, request, view):
        return is_teacher(request.user)

class IsStudent(permissions.BasePermission):
    """Unverified legacy teacher accounts retain student functionality."""

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active
                    and not user.is_staff and not is_teacher(user))

class IsTeacherOrAdmin(permissions.BasePermission):
    """Staff manage the catalog; approved teachers manage their own objects."""

    message = 'Изменять можно только собственные объекты каталога.'

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.is_active
                    and (user.is_staff or is_teacher(user)))

    def has_object_permission(self, request, view, obj):
        if not self.has_permission(request, view):
            return False
        if request.user.is_staff:
            return True
        # A link affects both endpoints, including when it is changed/deleted.
        if hasattr(obj, 'source_id') and hasattr(obj, 'target_id'):
            return (obj.source.created_by_id == request.user.id
                    and obj.target.created_by_id == request.user.id)
        return getattr(obj, 'created_by_id', None) == request.user.id
