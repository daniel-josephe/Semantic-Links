import React, { useEffect, useState, useRef } from 'react';
import { Card, Form, Input, Button, Select, Upload, Avatar, message, Spin, Row, Col, Descriptions, Progress } from 'antd';
import { UserOutlined, UploadOutlined, EditOutlined, HistoryOutlined, BookOutlined } from '@ant-design/icons';
import StudentProfile from './StudentProfile';
import TeacherProfile from './TeacherProfile';

const { Option } = Select;

const ProfilePage = () => {
  const [form] = Form.useForm();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [specialties, setSpecialties] = useState([]);
  const [courses, setCourses] = useState([]);
  const fileInputRef = useRef();
  const [isEditing, setIsEditing] = useState(false);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(null);

  useEffect(() => {
    fetchProfile();
    fetchSpecialties();
    fetchCourses();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/users/me/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!response.ok) throw new Error('Ошибка загрузки профиля');
      const data = await response.json();
      setProfile(data);
      form.setFieldsValue({
        first_name: cleanString(data.first_name) || '',
        last_name: cleanString(data.last_name) || '',
        patronymic: data.patronymic || '',
        course: data.course ? data.course.id : undefined,
        specialty: data.specialty ? data.specialty.id : undefined,
      });
      setCurrentAvatarUrl(data.profile_picture_url || null);
    } catch (e) {
      message.error(e.message || 'Ошибка загрузки профиля');
    } finally {
      setLoading(false);
    }
  };

  const fetchSpecialties = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/specialties/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setSpecialties(data);
      }
    } catch {}
  };

  const fetchCourses = async () => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/courses/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCourses(data);
      }
    } catch {}
  };

  const handleAvatarChange = (info) => {
    const file = info.file && info.file.originFileObj;
    if (!file) {
      setAvatarFile(null);
      setAvatarPreview(null);
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = e => setAvatarPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const formData = new FormData();

      // Append user data
      if (values.first_name) {
        formData.append('first_name', values.first_name);
      }
      if (values.last_name) {
        formData.append('last_name', values.last_name);
      }

      // Append other form values
      if (values.patronymic) {
        formData.append('patronymic', values.patronymic);
      }
      if (values.course) {
        formData.append('course_id', values.course);
      }
      if (values.specialty) {
        formData.append('specialty_id', values.specialty);
      }

      // Append avatar file if selected
      if (avatarFile) {
        formData.append('profile_picture', avatarFile);
      }

      // Send a single PATCH request with FormData
      const response = await fetch('http://127.0.0.1:8000/api/users/me/', {
        method: 'PATCH',
        headers: { 
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Ошибка сохранения профиля');
      }

      const updatedProfile = await response.json();
      setProfile(updatedProfile);
      
      // Update form values with the correct data structure
      form.setFieldsValue({
        first_name: updatedProfile.first_name || '',
        last_name: updatedProfile.last_name || '',
        patronymic: updatedProfile.patronymic || '',
        course: updatedProfile.course ? updatedProfile.course.id : undefined,
        specialty: updatedProfile.specialty ? updatedProfile.specialty.id : undefined,
      });

      // Update displayed avatar URL and clear preview state
      setCurrentAvatarUrl(updatedProfile.profile_picture_url || null);
      setAvatarPreview(null);
      setAvatarFile(null);

      message.success('Профиль успешно обновлен');
      setIsEditing(false);
    } catch (e) {
      message.error(e.message || 'Ошибка сохранения профиля');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    form.setFieldsValue({
      first_name: cleanString(profile.first_name) || '',
      last_name: cleanString(profile.last_name) || '',
      patronymic: profile.patronymic || '',
      course: profile.course ? profile.course.id : undefined,
      specialty: profile.specialty ? profile.specialty.id : undefined,
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setIsEditing(false);
  };

  // Helper function to clean string data
  const cleanString = (str) => {
    if (typeof str !== 'string') return str;
    // Remove various combinations of brackets, quotes, and backslashes
    return str.replace(/\\\[|\\\]|\'|"|\[|\]/g, '');
  };

  if (loading) {
    return <Spin size="large" style={{ display: 'block', margin: '80px auto' }} />;
  }

  if (!profile) {
    return <div style={{ textAlign: 'center', marginTop: 80 }}>Не удалось загрузить профиль</div>;
  }

  const isStudent = profile.role === 'student';
  const isTeacher = profile.role === 'teacher';

  if (isTeacher) {
    return (
      <Row justify="center" style={{ marginTop: 40, minHeight: '100vh', background: 'linear-gradient(135deg, #e0f7fa 0%, #f5f7fa 100%)' }}>
        <Col xs={24} sm={20} md={16} lg={12} xl={10}>
          <Card
            title={
              <span style={{ fontSize: 26, fontWeight: 700, color: '#222', display: 'flex', alignItems: 'center' }}>
                <UserOutlined style={{ color: '#1890ff', fontSize: 32, marginRight: 12 }} />
                Личный кабинет преподавателя
              </span>
            }
            style={{ borderRadius: 20, boxShadow: '0 4px 24px rgba(24,144,255,0.10)', background: '#fff', marginBottom: 32 }}
            extra={!isEditing && (
              <Button type="default" icon={<EditOutlined />} onClick={() => setIsEditing(true)}>
                Редактировать
              </Button>
            )}
          >
            {isEditing ? (
              <Form
                form={form}
                layout="vertical"
                initialValues={form.getFieldsValue()}
                onFinish={handleSave}
                style={{ marginTop: 8 }}
              >
                <Form.Item
                  label="Имя"
                  name="first_name"
                  rules={[{ required: true, message: 'Пожалуйста, введите имя' }]}
                >
                  <Input placeholder="Имя" />
                </Form.Item>
                <Form.Item
                  label="Фамилия"
                  name="last_name"
                  rules={[{ required: true, message: 'Пожалуйста, введите фамилию' }]}
                >
                  <Input placeholder="Фамилия" />
                </Form.Item>
                <Form.Item
                  label="Отчество"
                  name="patronymic"
                >
                  <Input placeholder="Отчество" />
                </Form.Item>
                <Form.Item
                  label="Специальность"
                  name="specialty"
                  rules={[{ required: true, message: 'Пожалуйста, выберите специальность' }]}
                >
                  <Select placeholder="Выберите специальность">
                    {specialties.map(s => (
                      <Option key={s.id} value={s.id}>{s.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
                <Form.Item>
                  <Button type="primary" htmlType="submit" loading={saving} style={{ width: 180, fontWeight: 500, fontSize: 16, marginRight: 12 }}>
                    Сохранить
                  </Button>
                  <Button onClick={handleCancelEdit} style={{ width: 180, fontWeight: 500, fontSize: 16 }}>
                    Отмена
                  </Button>
                </Form.Item>
              </Form>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
                  <Avatar size={96} src={currentAvatarUrl} icon={<UserOutlined />} style={{ background: '#e6f7ff', border: '4px solid #1890ff', marginBottom: 12 }} />
                  <div style={{ fontSize: 20, fontWeight: 600, color: '#1890ff', marginBottom: 4 }}>
                    {profile.first_name || 'Преподаватель'} {profile.last_name || ''}
                  </div>
                  <div style={{ color: '#888', fontSize: 15 }}>
                    Добро пожаловать в ваш личный кабинет!
                  </div>
                </div>
                <Descriptions column={1} bordered size="small" style={{ marginBottom: 32, borderRadius: 12 }}>
                  <Descriptions.Item label="Роль">Преподаватель</Descriptions.Item>
                  <Descriptions.Item label="Имя">{profile.first_name || 'Не указано'}</Descriptions.Item>
                  <Descriptions.Item label="Фамилия">{profile.last_name || 'Не указано'}</Descriptions.Item>
                  <Descriptions.Item label="Отчество">{profile.patronymic || 'Не указано'}</Descriptions.Item>
                  <Descriptions.Item label="Специальность">{profile.specialty?.name || profile.specialty?.id || 'Не указана'}</Descriptions.Item>
                </Descriptions>
                <Row gutter={[24, 24]}>
                  <Col xs={24} md={12}>
                    <Card
                      title={<span><HistoryOutlined style={{ color: '#faad14', marginRight: 8 }} />История активности</span>}
                      bordered={false}
                      style={{ boxShadow: '0 4px 24px rgba(24,144,255,0.06)', borderRadius: 16, marginBottom: 16 }}
                    >
                      <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                        <span style={{ color: '#888' }}>Последнее добавление:</span> <br />
                        <span style={{ color: '#222', fontWeight: 500 }}>{profile.last_added_term ? profile.last_added_term.name : 'Нет данных'}</span>
                      </div>
                      <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                        <span style={{ color: '#888' }}>Последнее редактирование:</span> <br />
                        <span style={{ color: '#222', fontWeight: 500 }}>{profile.last_edited_term ? profile.last_edited_term.name : 'Нет данных'}</span>
                      </div>
                      <div style={{ fontSize: 15, color: '#222' }}>
                        <span style={{ color: '#888' }}>Последнее создание связи:</span> <br />
                        <span style={{ color: '#222', fontWeight: 500 }}>{profile.last_created_link ? profile.last_created_link.name : 'Нет данных'}</span>
                      </div>
                    </Card>
                  </Col>
                  <Col xs={24} md={12}>
                    <Card
                      title={<span><BookOutlined style={{ color: '#1890ff', marginRight: 8 }} />Мои термины</span>}
                      bordered={false}
                      style={{ boxShadow: '0 4px 24px rgba(24,144,255,0.06)', borderRadius: 16, marginBottom: 16 }}
                    >
                      <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                        <span style={{ color: '#888' }}>Создано терминов:</span> <br />
                        <span style={{ color: '#1890ff', fontWeight: 600, fontSize: 22 }}>{profile.created_terms_count ?? 'Нет данных'}</span>
                      </div>
                      <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                        <span style={{ color: '#888' }}>Связанных дисциплин:</span> <br />
                        <span style={{ color: '#52c41a', fontWeight: 600, fontSize: 22 }}>{profile.related_disciplines_count ?? 'Нет данных'}</span>
                      </div>
                      <div style={{ fontSize: 15, color: '#222' }}>
                        <span style={{ color: '#888' }}>Терминов без связей:</span> <br />
                        <span style={{ color: '#faad14', fontWeight: 600, fontSize: 22 }}>{profile.terms_without_links_count ?? 'Нет данных'}</span>
                      </div>
                    </Card>
                  </Col>
                </Row>
              </>
            )}
          </Card>
        </Col>
      </Row>
    );
  }

  if (isStudent) {
    return (
      <Row justify="center" style={{ marginTop: 40, minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #e0f7fa 100%)' }}>
        <Col xs={24} sm={20} md={16} lg={12} xl={10}>
          <Card
            title={
              <span style={{ fontSize: 26, fontWeight: 700, color: '#222', display: 'flex', alignItems: 'center' }}>
                <UserOutlined style={{ color: '#1890ff', fontSize: 32, marginRight: 12 }} />
                Личный кабинет студента
              </span>
            }
            style={{ borderRadius: 20, boxShadow: '0 4px 24px rgba(24,144,255,0.10)', background: '#fff', marginBottom: 32 }}
            extra={!isEditing && (
              <Button type="default" icon={<EditOutlined />} onClick={() => setIsEditing(true)}>
                Редактировать
              </Button>
            )}
          >
            {isEditing ? (
              <Form
                form={form}
                layout="vertical"
                initialValues={form.getFieldsValue()}
                onFinish={handleSave}
                style={{ marginTop: 8 }}
              >
                <Form.Item
                  label="Имя"
                  name="first_name"
                  rules={[{ required: true, message: 'Пожалуйста, введите имя' }]}
                >
                  <Input placeholder="Имя" />
                </Form.Item>
                <Form.Item
                  label="Фамилия"
                  name="last_name"
                  rules={[{ required: true, message: 'Пожалуйста, введите фамилию' }]}
                >
                  <Input placeholder="Фамилия" />
                </Form.Item>
                <Form.Item
                  label="Отчество"
                  name="patronymic"
                >
                  <Input placeholder="Отчество" />
                </Form.Item>
                <Form.Item
                  label="Курс"
                  name="course"
                  rules={[{ required: true, message: 'Пожалуйста, выберите курс' }]}
                >
                  <Select placeholder="Выберите курс">
                    {courses.map(c => (
                      <Option key={c.id} value={c.id}>{c.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
                <Form.Item
                  label="Специальность"
                  name="specialty"
                  rules={[{ required: true, message: 'Пожалуйста, выберите специальность' }]}
                >
                  <Select placeholder="Выберите специальность">
                    {specialties.map(s => (
                      <Option key={s.id} value={s.id}>{s.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
                <Form.Item>
                  <Button type="primary" htmlType="submit" loading={saving} style={{ width: 180, fontWeight: 500, fontSize: 16, marginRight: 12 }}>
                    Сохранить
                  </Button>
                  <Button onClick={handleCancelEdit} style={{ width: 180, fontWeight: 500, fontSize: 16 }}>
                    Отмена
                  </Button>
                </Form.Item>
              </Form>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
                  <Avatar size={96} src={currentAvatarUrl} icon={<UserOutlined />} style={{ background: '#e6f7ff', border: '4px solid #1890ff', marginBottom: 12 }} />
                  <div style={{ fontSize: 20, fontWeight: 600, color: '#1890ff', marginBottom: 4 }}>
                    {profile.first_name || 'Студент'} {profile.last_name || ''}
                  </div>
                  <div style={{ color: '#888', fontSize: 15 }}>
                    Добро пожаловать в ваш личный кабинет!
                  </div>
                </div>
                <Descriptions column={1} bordered size="small" style={{ marginBottom: 32, borderRadius: 12 }}>
                  <Descriptions.Item label="Роль">Студент</Descriptions.Item>
                  <Descriptions.Item label="Имя">{profile.first_name || 'Не указано'}</Descriptions.Item>
                  <Descriptions.Item label="Фамилия">{profile.last_name || 'Не указано'}</Descriptions.Item>
                  <Descriptions.Item label="Отчество">{profile.patronymic || 'Не указано'}</Descriptions.Item>
                  <Descriptions.Item label="Курс">{profile.course?.name || profile.course?.id || 'Не указан'}</Descriptions.Item>
                  <Descriptions.Item label="Специальность">{profile.specialty?.name || profile.specialty?.id || 'Не указана'}</Descriptions.Item>
                </Descriptions>
                <Row gutter={[24, 24]}>
                  <Col xs={24} md={12}>
                    <Card
                      title={<span><HistoryOutlined style={{ color: '#faad14', marginRight: 8 }} />История изучения</span>}
                      bordered={false}
                      style={{ boxShadow: '0 4px 24px rgba(24,144,255,0.06)', borderRadius: 16, marginBottom: 16 }}
                    >
                      {profile.last_viewed_term ? (
                        <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                          <span style={{ color: '#888' }}>Последнее изученное:</span> <br />
                          <span style={{ color: '#222', fontWeight: 500 }}>
                            {profile.last_viewed_term.name} ({new Date(profile.last_viewed_term.viewed_at).toLocaleDateString()})
                          </span>
                        </div>
                      ) : (
                        <div style={{ fontSize: 15, color: '#888', marginBottom: 8 }}>
                          Вы пока не изучили ни одного термина.
                        </div>
                      )}
                      <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                        <span style={{ color: '#888' }}>Просмотрено сегодня:</span> <br />
                        <span style={{ color: '#1890ff', fontWeight: 600, fontSize: 22 }}>{profile.today_studied_count || 0}</span> терминов
                      </div>
                      <div style={{ fontSize: 15, color: '#222' }}>
                        <span style={{ color: '#888' }}>Просмотрено за неделю:</span> <br />
                        <span style={{ color: '#52c41a', fontWeight: 600, fontSize: 22 }}>{profile.weekly_studied_count || 0}</span> терминов
                      </div>
                    </Card>
                  </Col>
                  <Col xs={24} md={12}>
                    <Card
                      title={<span><BookOutlined style={{ color: '#1890ff', marginRight: 8 }} />Статистика изучения</span>}
                      bordered={false}
                      style={{ boxShadow: '0 4px 24px rgba(24,144,255,0.06)', borderRadius: 16, marginBottom: 16 }}
                    >
                      <div style={{ fontSize: 15, color: '#222', marginBottom: 8 }}>
                        <span style={{ color: '#888' }}>Всего уникальных терминов изучено:</span> <br />
                        <span style={{ color: '#faad14', fontWeight: 600, fontSize: 22 }}>{profile.total_studied_count || 0}</span>
                      </div>
                    </Card>
                  </Col>
                </Row>
                <h4 style={{ fontSize: 18, fontWeight: 600, marginBottom: 10, marginTop: 24 }}>Изучаемые дисциплины</h4>
                {profile.disciplines_progress && profile.disciplines_progress.length > 0 ? (
                  <Row gutter={[16, 16]}>
                    {profile.disciplines_progress.map(discipline => (
                      <Col xs={24} sm={12} md={12} lg={8} key={discipline.id}>
                        <Card size="small" title={<>📘 {discipline.name}</>} style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                          <div style={{ display: 'flex', alignItems: 'center' }}>
                            <span style={{ marginRight: 8 }}>{discipline.studied_count} из {discipline.total_count} терминов</span>
                            <Progress percent={discipline.progress_percent} size="small" showInfo={false} style={{ flexGrow: 1 }} />
                            <span style={{ marginLeft: 8 }}>{discipline.progress_percent}%</span>
                          </div>
                        </Card>
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <Card size="small" style={{ borderRadius: 10, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
                    <p style={{ textAlign: 'center', color: '#888' }}>
                      Вы ещё не начали изучать ни одной дисциплины. Начните с раздела «Поиск» или «Граф связей».
                    </p>
                  </Card>
                )}
              </>
            )}
          </Card>
        </Col>
      </Row>
    );
  }

  return (
    <Row justify="center" style={{ marginTop: 40 }}>
      <Col xs={24} sm={20} md={16} lg={12} xl={10}>
        <Card
          title={<span style={{ fontSize: 22, fontWeight: 600 }}>Личный кабинет</span>}
          style={{ borderRadius: 16, boxShadow: '0 2px 12px rgba(24,144,255,0.04)' }}
          extra={!isEditing && (
            <Button type="default" icon={<EditOutlined />} onClick={() => setIsEditing(true)}>Редактировать</Button>
          )}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
            <Upload
              showUploadList={false}
              beforeUpload={() => false}
              onChange={handleAvatarChange}
              accept="image/*"
              style={{ marginBottom: 12 }}
            >
              <Avatar
                size={96}
                src={isEditing && avatarPreview ? avatarPreview : currentAvatarUrl}
                icon={<UserOutlined />}
                style={{ marginBottom: 12, background: '#f0f2f5', cursor: isEditing ? 'pointer' : 'default' }}
              />
              {isEditing && <div style={{ color: '#1890ff', marginTop: 8, cursor: 'pointer' }}>Загрузить фото</div>}
            </Upload>
          </div>

          {isEditing ? (
            <Form
              form={form}
              layout="vertical"
              initialValues={form.getFieldsValue()}
              onFinish={handleSave}
              style={{ marginTop: 8 }}
            >
              <Form.Item
                label="Имя"
                name="first_name"
                rules={[{ required: true, message: 'Пожалуйста, введите имя' }]}
              >
                <Input placeholder="Имя" />
              </Form.Item>
              <Form.Item
                label="Фамилия"
                name="last_name"
                rules={[{ required: true, message: 'Пожалуйста, введите фамилию' }]}
              >
                <Input placeholder="Фамилия" />
              </Form.Item>
              <Form.Item
                label="Отчество"
                name="patronymic"
              >
                <Input placeholder="Отчество" />
              </Form.Item>
              {isStudent && (
                <>
                  <Form.Item
                    label="Курс"
                    name="course"
                    rules={[{ required: true, message: 'Пожалуйста, выберите курс' }]}
                  >
                    <Select placeholder="Выберите курс">
                      {courses.map(c => (
                        <Option key={c.id} value={c.id}>{c.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                  <Form.Item
                    label="Специальность"
                    name="specialty"
                    rules={[{ required: true, message: 'Пожалуйста, выберите специальность' }]}
                  >
                    <Select placeholder="Выберите специальность">
                      {specialties.map(s => (
                        <Option key={s.id} value={s.id}>{s.name}</Option>
                      ))}
                    </Select>
                  </Form.Item>
                </>
              )}
              {isTeacher && (
                <Form.Item
                  label="Специальность"
                  name="specialty"
                  rules={[{ required: true, message: 'Пожалуйста, выберите специальность' }]}
                >
                  <Select placeholder="Выберите специальность">
                    {specialties.map(s => (
                      <Option key={s.id} value={s.id}>{s.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
              )}
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={saving} style={{ width: 180, fontWeight: 500, fontSize: 16, marginRight: 12 }}>
                  Сохранить
                </Button>
                <Button onClick={handleCancelEdit} style={{ width: 180, fontWeight: 500, fontSize: 16 }}>
                  Отмена
                </Button>
              </Form.Item>
            </Form>
          ) : (
            <div>
              <Descriptions column={1} bordered size="small">
                <Descriptions.Item label="Роль">{profile.role === 'student' ? 'Студент' : 'Преподаватель'}</Descriptions.Item>
                <Descriptions.Item label="Имя">{cleanString(profile.first_name) || 'Не указано'}</Descriptions.Item>
                <Descriptions.Item label="Фамилия">{cleanString(profile.last_name) || 'Не указано'}</Descriptions.Item>
                <Descriptions.Item label="Отчество">{profile.patronymic || 'Не указано'}</Descriptions.Item>
                {isStudent && <Descriptions.Item label="Курс">{profile.course?.name || profile.course?.id || 'Не указан'}</Descriptions.Item>}
                <Descriptions.Item label="Специальность">{profile.specialty?.name || profile.specialty?.id || 'Не указана'}</Descriptions.Item>
              </Descriptions>

              {isTeacher && (
                <>
                  <Card
                    style={{
                      marginTop: 24,
                      boxShadow: '0 4px 24px rgba(24,144,255,0.10)',
                      borderRadius: 16,
                      maxWidth: 700,
                      marginLeft: 'auto',
                      marginRight: 'auto',
                      padding: 32,
                    }}
                  >
                    <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 15 }}>История активности</h3>
                    <p>Последнее добавление: {profile.last_added_term ? profile.last_added_term.name : 'Нет данных'}</p>
                    <p>Последнее редактирование: {profile.last_edited_term ? profile.last_edited_term.name : 'Нет данных'}</p>
                    <p>Последнее создание связи: {profile.last_created_link ? profile.last_created_link.name : 'Нет данных'}</p>
                  </Card>
                  <Card
                    style={{
                      marginTop: 24,
                      boxShadow: '0 4px 24px rgba(24,144,255,0.10)',
                      borderRadius: 16,
                      maxWidth: 700,
                      marginLeft: 'auto',
                      marginRight: 'auto',
                      padding: 32,
                    }}
                  >
                    <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 15 }}>Мои термины</h3>
                    <p>Создано терминов: {profile.created_terms_count ?? 'Нет данных'}</p>
                    <p>Связанных дисциплин: {profile.related_disciplines_count ?? 'Нет данных'}</p>
                    <p>Терминов без связей: {profile.terms_without_links_count ?? 'Нет данных'}</p>
                  </Card>
                </>
              )}

              {isStudent && (
                <div style={{ marginTop: 30 }}>
                  {/* История изучения */}
                  <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 15 }}>История изучения</h3>
                  <Card size="small" style={{ marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: 8 }}>
                    {profile.last_viewed_term ? (
                      <p>🧠 <strong>Последнее изученное:</strong> {profile.last_viewed_term.name} ({new Date(profile.last_viewed_term.viewed_at).toLocaleDateString()})</p>
                    ) : (
                      <p>🧠 Вы пока не изучили ни одного термина.</p>
                    )}
                    <p>📥 <strong>Просмотрено сегодня:</strong> {profile.today_studied_count || 0} терминов</p>
                    <p>➕ <strong>Просмотрено за неделю:</strong> {profile.weekly_studied_count || 0} терминов</p>
                  </Card>

                  {/* Блок Сегодня изучено / Всего изучено */}
                  <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 15 }}>Статистика изучения</h3>
                  <Card size="small" style={{ marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: 8 }}>
                    <p><strong>Всего уникальных терминов изучено:</strong> {profile.total_studied_count || 0}</p>
                  </Card>

                  {/* Блок Изучаемые дисциплины */}
                  <h4 style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>Изучаемые дисциплины</h4>
                  {profile.disciplines_progress && profile.disciplines_progress.length > 0 ? (
                    <Row gutter={[16, 16]}>
                      {profile.disciplines_progress.map(discipline => (
                        <Col xs={24} sm={12} md={12} lg={8} key={discipline.id}>
                          <Card size="small" title={<>📘 {discipline.name}</>}>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                              <span style={{ marginRight: 8 }}>{discipline.studied_count} из {discipline.total_count} терминов</span>
                              <Progress percent={discipline.progress_percent} size="small" showInfo={false} style={{ flexGrow: 1 }} />
                              <span style={{ marginLeft: 8 }}>{discipline.progress_percent}%</span>
                            </div>
                          </Card>
                        </Col>
                      ))}
                    </Row>
                  ) : (
                    <Card size="small">
                      <p style={{ textAlign: 'center', color: '#888' }}>
                        Вы ещё не начали изучать ни одной дисциплины. Начните с раздела «Поиск» или «Граф связей».
                      </p>
                    </Card>
                  )}
                </div>
              )}
            </div>
          )}
        </Card>
      </Col>
    </Row>
  );
};

export default ProfilePage;