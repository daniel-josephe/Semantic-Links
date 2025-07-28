import React, { useState, useEffect } from 'react';
import { Route, Routes, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, message } from 'antd';
import GraphView from './GraphView';
import Recommendations from './components/student/Recommendations';
import SavedTerms from './components/student/SavedTerms';
import TermManagement from './components/teacher/TermManagement';
import Register from './components/auth/Register';
import HomePage from './components/home/HomePage';
import Login from './components/auth/Login';
import ProfilePage from '../../semantic_core/frontend/src/components/profile/ProfilePage';
import { HomeOutlined, SearchOutlined, BookOutlined, EditOutlined, LogoutOutlined } from '@ant-design/icons';
import styled from 'styled-components';

const { Header, Content, Footer } = Layout;

const StyledLayout = styled(Layout)`
  min-height: 100vh;
`;

const StyledHeader = styled(Header)`
  position: fixed;
  z-index: 1;
  width: 100%;
  padding: 0;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
`;

const StyledContent = styled(Content)`
  padding: 0 50px;
  margin-top: 64px;
`;

const StyledFooter = styled(Footer)`
  text-align: center;
  background: #f0f2f5;
`;

const Logo = styled.div`
  float: left;
  margin-right: 24px;
  font-size: 20px;
  font-weight: bold;
  color: #1890ff;
`;

const ProtectedRoute = ({ children, requiredRole }) => {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    
    if (!token) {
        return <Navigate to="/" replace />;
    }
    
    if (requiredRole && userRole !== requiredRole) {
        message.error('У вас нет доступа к этой странице');
        return <Navigate to="/home" replace />;
    }
    
    return children;
};

const App = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [userRole, setUserRole] = useState(localStorage.getItem('userRole'));

  useEffect(() => {
    const onStorage = () => {
      setToken(localStorage.getItem('token'));
      setUserRole(localStorage.getItem('userRole'));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    setToken(localStorage.getItem('token'));
    setUserRole(localStorage.getItem('userRole'));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userRole');
    message.success('Вы вышли из аккаунта');
    navigate('/login');
  };

  const showMenu = !['/login', '/register'].includes(location.pathname);

  return (
    <StyledLayout>
      {showMenu && (
        <StyledHeader>
          <Logo>
            <Link to="/">Semantic Links</Link>
          </Logo>
          <Menu mode="horizontal" selectedKeys={[location.pathname]}>
            <Menu.Item key="/home" icon={<HomeOutlined />}>
              <Link to="/home">Главная</Link>
            </Menu.Item>
            <Menu.Item key="/graph" icon={<SearchOutlined />}>
              <Link to="/graph">Граф связей</Link>
            </Menu.Item>
            <Menu.Item key="/search" icon={<SearchOutlined />}>
              <Link to="/search">AI-поиск</Link>
            </Menu.Item>
            <Menu.Item key="/saved" icon={<BookOutlined />}>
              <Link to="/saved">Сохраненные термины</Link>
            </Menu.Item>
            {token ? (
              <Menu.Item key="logout" style={{ float: 'right', marginLeft: 'auto' }}>
                <Button type="link" icon={<LogoutOutlined />} onClick={handleLogout}>
                  Выйти
                </Button>
              </Menu.Item>
            ) : (
              <Menu.Item key="login" style={{ float: 'right', marginLeft: 'auto' }}>
                <Button type="primary" onClick={() => navigate('/login')}>
                  Войти
                </Button>
              </Menu.Item>
            )}
          </Menu>
        </StyledHeader>
      )}
      <StyledContent>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={
            token ? <Navigate to="/home" replace /> : <Login />
          } />
          <Route path="/register" element={
            token ? <Navigate to="/home" replace /> : <Register />
          } />
          <Route path="/home" element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          } />
          <Route path="/search" element={
            <ProtectedRoute>
              <Recommendations />
            </ProtectedRoute>
          } />
          <Route path="/saved" element={
            <ProtectedRoute>
              <SavedTerms />
            </ProtectedRoute>
          } />
          <Route path="/graph" element={
            <ProtectedRoute>
              <GraphView />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />
        </Routes>
      </StyledContent>
      <StyledFooter>
        Semantic Links ©{new Date().getFullYear()} Created for Students
      </StyledFooter>
    </StyledLayout>
  );
};

export default App;