"""Regression coverage for audit P0: privileges, disclosure, keys, rollback."""
import importlib
from hashlib import sha256
from unittest.mock import patch

from django.contrib.auth.models import Permission, User
from django.core.exceptions import ImproperlyConfigured
from django.db import connection
from django.db.migrations.exceptions import IrreversibleError
from django.db.migrations.executor import MigrationExecutor
from django.test import SimpleTestCase, TransactionTestCase
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import AccessToken

from .models import Course, Discipline, Profile, SemanticLink, Specialty, Term
from semantic_core.security import validate_secret_key


PASSWORD = 'Unrelated!random-passphrase-274'


class RegistrationSecurityTests(APITestCase):
    def test_public_registration_cannot_select_teacher_or_admin(self):
        for role in ('teacher', 'admin'):
            with self.subTest(role=role):
                response = self.client.post('/api/register/', {
                    'username': 'attacker', 'password': PASSWORD, 'role': role,
                }, format='json')
                self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(username='attacker').exists())

    def test_registration_cannot_inject_privileges(self):
        response = self.client.post('/api/register/', {
            'username': 'student', 'password': PASSWORD,
            'is_staff': True, 'is_superuser': True, 'teacher_approved': True,
            'profile': {'role': 'teacher', 'teacher_approved': True},
        }, format='json')
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(username='student')
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertEqual(user.profile.role, 'student')
        self.assertFalse(user.profile.teacher_approved)
        self.assertTrue(user.check_password(PASSWORD))
        self.assertNotIn('password', response.data)

    def test_weak_password_is_rejected(self):
        response = self.client.post('/api/register/', {
            'username': 'weak', 'password': '1',
        }, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('password', response.data)
        self.assertFalse(User.objects.filter(username='weak').exists())

    @patch('core.serializers.Profile.objects.create', side_effect=RuntimeError('profile failure'))
    def test_profile_failure_rolls_back_account(self, create_profile):
        with self.assertRaises(RuntimeError):
            self.client.post('/api/register/', {
                'username': 'incomplete', 'password': PASSWORD,
            }, format='json')
        self.assertFalse(User.objects.filter(username='incomplete').exists())


class CatalogSecurityTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user('owner', email='private@example.test', password=PASSWORD)
        cls.other = User.objects.create_user('other', password=PASSWORD)
        cls.student = User.objects.create_user('student', password=PASSWORD)
        cls.legacy = User.objects.create_user('unverified', password=PASSWORD)
        cls.admin = User.objects.create_user('administrator', is_staff=True)
        for user in (cls.owner, cls.other):
            Profile.objects.create(user=user, role='teacher', teacher_approved=True)
        Profile.objects.create(user=cls.student)
        Profile.objects.create(user=cls.legacy, role='teacher')
        cls.discipline = Discipline.objects.create(name='Owned discipline', created_by=cls.owner)
        cls.course = Course.objects.create(name='Owned course', created_by=cls.owner)
        cls.specialty = Specialty.objects.create(name='Shared specialty')
        cls.term = Term.objects.create(name='Owned term', definition='definition',
                                       discipline=cls.discipline, created_by=cls.owner)
        cls.second = Term.objects.create(name='Second term', definition='definition',
                                         discipline=cls.discipline, created_by=cls.owner)
        cls.foreign = Term.objects.create(name='Foreign term', definition='definition',
                                          discipline=cls.discipline, created_by=cls.other)
        cls.link = SemanticLink.objects.create(source=cls.term, target=cls.second, link_type='related')

    def resources(self):
        return (
            ('terms', self.term, {'definition': 'changed', 'discipline_id': self.discipline.pk}),
            ('disciplines', self.discipline, {'name': 'changed'}),
            ('courses', self.course, {'name': 'changed'}),
            ('links', self.link, {'link_type': 'changed'}),
        )

    def test_anonymous_student_unverified_and_other_teacher_cannot_modify_objects(self):
        for user in (None, self.student, self.legacy, self.other):
            self.client.force_authenticate(user)
            for resource, instance, payload in self.resources():
                for method in ('patch', 'put', 'delete'):
                    with self.subTest(user=str(user), resource=resource, method=method):
                        response = getattr(self.client, method)(
                            f'/api/{resource}/{instance.pk}/', payload, format='json'
                        )
                        self.assertIn(response.status_code, (401, 403))
                        self.assertTrue(type(instance).objects.filter(pk=instance.pk).exists())
        self.term.refresh_from_db()
        self.assertEqual(self.term.definition, 'definition')

    def test_owner_and_admin_can_edit_owned_resources(self):
        for user in (self.owner, self.admin):
            self.client.force_authenticate(user)
            for resource, instance, payload in self.resources():
                with self.subTest(user=user.username, resource=resource):
                    response = self.client.patch(f'/api/{resource}/{instance.pk}/', payload, format='json')
                    self.assertEqual(response.status_code, 200, response.data)

    def test_owner_and_admin_can_delete_unshared_objects(self):
        for user in (self.owner, self.admin):
            self.client.force_authenticate(user)
            discipline = Discipline.objects.create(name='Disposable', created_by=self.owner)
            course = Course.objects.create(name='Disposable', created_by=self.owner)
            term = Term.objects.create(name=f'Disposable {user.pk}', definition='d',
                                       discipline=discipline, created_by=self.owner)
            link = SemanticLink.objects.create(source=term, target=self.second, link_type='related')
            for resource, obj in (('links', link), ('terms', term), ('courses', course), ('disciplines', discipline)):
                response = self.client.delete(f'/api/{resource}/{obj.pk}/')
                self.assertEqual(response.status_code, 204, response.data)

    def test_unverified_teacher_and_student_cannot_create_catalog_objects(self):
        for user in (self.student, self.legacy):
            self.client.force_authenticate(user)
            for resource in ('terms', 'disciplines', 'courses', 'specialties', 'links'):
                self.assertEqual(self.client.post(f'/api/{resource}/', {}, format='json').status_code, 403)

    def test_create_records_server_owner_not_supplied_owner(self):
        self.client.force_authenticate(self.owner)
        for resource, model, payload in (
            ('terms', Term, {'name': 'New term', 'definition': 'd', 'discipline_id': self.discipline.pk}),
            ('disciplines', Discipline, {'name': 'New discipline'}),
            ('courses', Course, {'name': 'New course'}),
        ):
            response = self.client.post(f'/api/{resource}/', {**payload, 'created_by': self.other.pk}, format='json')
            self.assertEqual(response.status_code, 201, response.data)
            self.assertEqual(model.objects.get(pk=response.data['id']).created_by_id, self.owner.pk)

    def test_ownerless_records_are_admin_only(self):
        self.discipline.created_by = None
        self.discipline.save()
        self.client.force_authenticate(self.owner)
        url = f'/api/disciplines/{self.discipline.pk}/'
        self.assertEqual(self.client.patch(url, {'name': 'taken'}).status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(url, {'name': 'admin edit'}).status_code, 200)

    def test_specialties_are_admin_managed(self):
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post('/api/specialties/', {'name': 'x'}).status_code, 403)
        self.assertEqual(self.client.patch(f'/api/specialties/{self.specialty.pk}/', {'name': 'x'}).status_code, 403)
        self.assertEqual(self.client.delete(f'/api/specialties/{self.specialty.pk}/').status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post('/api/specialties/', {'name': 'x'}).status_code, 201)

    def test_link_creation_and_retarget_cannot_touch_foreign_terms(self):
        self.client.force_authenticate(self.owner)
        for source, target in ((self.term, self.foreign), (self.foreign, self.term)):
            response = self.client.post('/api/links/', {
                'source_id': source.pk, 'target_id': target.pk, 'link_type': 'related',
            }, format='json')
            self.assertEqual(response.status_code, 403, response.data)
        for field in ('source_id', 'target_id'):
            response = self.client.patch(f'/api/links/{self.link.pk}/', {field: self.foreign.pk}, format='json')
            self.assertEqual(response.status_code, 403, response.data)
        self.link.refresh_from_db()
        self.assertEqual(self.link.source_id, self.term.pk)
        self.assertEqual(self.link.target_id, self.second.pk)

    def test_links_can_be_created_and_updated_without_false_duplicate(self):
        self.client.force_authenticate(self.owner)
        payload = {'source_id': self.second.pk, 'target_id': self.term.pk, 'link_type': 'part_of'}
        response = self.client.post('/api/links/', payload, format='json')
        self.assertEqual(response.status_code, 201, response.data)
        url = f"/api/links/{response.data['id']}/"
        self.assertEqual(self.client.put(url, payload, format='json').status_code, 200)
        self.assertEqual(self.client.patch(url, {'link_type': 'is_a'}, format='json').status_code, 200)

    def test_deletion_cannot_cascade_to_other_owners(self):
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f'/api/disciplines/{self.discipline.pk}/')
        self.assertEqual(response.status_code, 403)
        self.foreign.refresh_from_db()
        self.assertEqual(self.foreign.discipline_id, self.discipline.pk)
        self.foreign.course = self.course
        self.foreign.save()
        self.assertEqual(self.client.delete(f'/api/courses/{self.course.pk}/').status_code, 403)
        shared = SemanticLink.objects.create(source=self.term, target=self.foreign, link_type='shared')
        self.assertEqual(self.client.delete(f'/api/terms/{self.term.pk}/').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/links/{shared.pk}/').status_code, 403)
        self.assertTrue(SemanticLink.objects.filter(pk=shared.pk).exists())

    def test_public_api_returns_only_public_author_fields(self):
        for url in ('/api/terms/', f'/api/terms/{self.term.pk}/', '/api/links/'):
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
            self.assertNotIn('private@example.test', str(response.data))
            self.assert_public_authors(response.data)

    def assert_public_authors(self, value):
        if isinstance(value, dict):
            if value.get('created_by'):
                self.assertEqual(set(value['created_by']), {'id', 'username'})
            for item in value.values():
                self.assert_public_authors(item)
        elif isinstance(value, list):
            for item in value:
                self.assert_public_authors(item)

    def test_connections_and_private_profile_keep_separate_contracts(self):
        self.client.force_authenticate(self.owner)
        response = self.client.get(f'/api/terms/{self.term.pk}/connections/')
        self.assertEqual(response.status_code, 200, response.data)
        self.assert_public_authors(response.data)
        response = self.client.get('/api/users/me/')
        self.assertEqual(response.status_code, 200)
        self.assertIn('first_name', response.data)
        self.assertIn('total_studied_count', response.data)

    def test_profile_patch_cannot_grant_approval(self):
        self.client.force_authenticate(self.legacy)
        response = self.client.patch('/api/users/me/', {
            'role': 'teacher', 'teacher_approved': True,
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.legacy.profile.refresh_from_db()
        self.assertFalse(self.legacy.profile.teacher_approved)
        self.assertEqual(response.data['role'], 'student')

    def test_existing_jwt_cannot_keep_revoked_teacher_privileges(self):
        token = str(AccessToken.for_user(self.owner))
        Profile.objects.filter(user=self.owner).update(teacher_approved=False)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(self.client.post('/api/disciplines/', {'name': 'forbidden'}).status_code, 403)


class SecretKeySecurityTests(SimpleTestCase):
    def test_missing_and_placeholder_keys_are_rejected(self):
        for value in ('', None, 'replace-with-a-long-random-secret'):
            with self.assertRaises(ImproperlyConfigured):
                validate_secret_key(value)

    def test_compromised_key_fingerprint_is_rejected_without_logging_key(self):
        value = 'synthetic-compromised-value'
        with patch('semantic_core.security.COMPROMISED_KEY_DIGESTS', {sha256(value.encode()).hexdigest()}):
            with self.assertRaises(ImproperlyConfigured) as result:
                validate_secret_key(value)
            self.assertNotIn(value, str(result.exception))

    def test_new_key_is_accepted(self):
        self.assertEqual(validate_secret_key('new-independent-secret'), 'new-independent-secret')


class TeacherApprovalAdminTests(APITestCase):
    def setUp(self):
        self.teacher = User.objects.create_user('candidate', password=PASSWORD)
        self.profile = Profile.objects.create(user=self.teacher, role='teacher')
        self.url = f'/admin/core/profile/{self.profile.pk}/change/'

    def test_staff_cannot_approve_even_with_profile_model_permission(self):
        staff = User.objects.create_user('staff', is_staff=True)
        staff.user_permissions.add(Permission.objects.get(codename='change_profile'))
        self.client.force_login(staff)
        response = self.client.post(self.url, {'role': 'teacher', 'teacher_approved': 'on'})
        self.assertEqual(response.status_code, 403)
        self.profile.refresh_from_db()
        self.assertFalse(self.profile.teacher_approved)

    def test_superuser_can_approve_and_revoke_teacher(self):
        admin = User.objects.create_superuser('superuser', password=PASSWORD)
        self.client.force_login(admin)
        response = self.client.post(self.url, {'role': 'teacher', 'teacher_approved': 'on'})
        self.assertEqual(response.status_code, 302)
        self.profile.refresh_from_db()
        self.assertTrue(self.profile.teacher_approved)
        response = self.client.post(self.url, {'role': 'teacher'})
        self.assertEqual(response.status_code, 302)
        self.profile.refresh_from_db()
        self.assertFalse(self.profile.teacher_approved)


class SeedRollbackSecurityTests(TransactionTestCase):
    def test_rollback_stops_and_preserves_catalog(self):
        latest = [('core', '0018_profile_teacher_approved')]
        executor = MigrationExecutor(connection)
        target = [('core', '0011_add_test_terms')]
        try:
            executor.migrate(target)
            apps = executor.loader.project_state(target).apps
            discipline = apps.get_model('core', 'Discipline').objects.create(name='User discipline')
            course = apps.get_model('core', 'Course').objects.create(name='User course')
            term = apps.get_model('core', 'Term').objects.create(
                name='User data must survive', definition='d', discipline=discipline, course=course
            )
            with self.assertRaises(IrreversibleError):
                MigrationExecutor(connection).migrate([('core', '0010_neuralnetworklog')])
            self.assertTrue(apps.get_model('core', 'Term').objects.filter(pk=term.pk).exists())
            self.assertTrue(apps.get_model('core', 'Course').objects.filter(pk=course.pk).exists())
            self.assertTrue(apps.get_model('core', 'Discipline').objects.filter(pk=discipline.pk).exists())
        finally:
            MigrationExecutor(connection).migrate(latest)

    def test_seed_migration_is_explicitly_irreversible(self):
        migration = importlib.import_module('core.migrations.0011_add_test_terms')
        self.assertFalse(migration.Migration.operations[0].reversible)
