import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Input, Button, Card, Typography, message, Spin } from 'antd';
import { UserOutlined, LockOutlined, LoginOutlined } from '@ant-design/icons';
import { apiUrl } from '../../utils/api';

const { Title } = Typography;

const Login = ({ onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const response = await fetch(apiUrl('login/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: values.username,
          password: values.password,
        }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Неверное имя пользователя или пароль');
      }
      const data = await response.json();
      localStorage.setItem('token', data.access);
      localStorage.setItem('refreshToken', data.refresh);
      // Сохраняем роль пользователя из ответа
      if (data.user && data.user.profile && data.user.profile.role) {
        localStorage.setItem('userRole', data.user.profile.role);
      }
      message.success('Успешный вход!');
      setTimeout(() => {
        const role = data.user && data.user.profile && data.user.profile.role;
        if (role === 'student') {
          navigate('/profile');
        } else {
          navigate('/home');
        }
      }, 100);
      if (onSuccess) onSuccess();
    } catch (error) {
      message.error(error.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex', 
      justifyContent: 'center', 
      background: '#f5f5f5',
      paddingBottom: '40px',
    }}>
      <Card style={{ width: 350, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Title level={2} style={{ marginBottom: 0 }}>Вход в систему</Title>
        </div>
        <Form
          name="login"
          initialValues={{ remember: true }}
          onFinish={onFinish}
          layout="vertical"
        >
          <Form.Item
            name="username"
            label="Имя пользователя"
            rules={[{ required: true, message: 'Пожалуйста, введите имя пользователя!' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Имя пользователя" size="large" autoFocus />
          </Form.Item>

          <Form.Item
            name="password"
            label="Пароль"
            rules={[{ required: true, message: 'Пожалуйста, введите пароль!' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Пароль" size="large" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<LoginOutlined />} size="large" block loading={loading}>
              Войти
            </Button>
          </Form.Item>
        </Form>
        {loading && (
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Spin />
          </div>
        )}
      </Card>
    </div>
  );
};

export default Login;