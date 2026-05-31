import React, { useState } from 'react';
import { Route, Routes, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Tabs, message } from 'antd';
import GraphView from './GraphView';
import Recommendations from './components/student/Recommendations';
import SavedTerms from './components/student/SavedTerms';
import TermManagement from './components/teacher/TermManagement';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import HomePage from './components/home/HomePage';
import { HomeOutlined, SearchOutlined, BookOutlined, EditOutlined, LogoutOutlined, ShareAltOutlined, UserOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import AuthTabs from './components/auth/AuthTabs';
import ProfilePage from './components/Profile_1/ProfilePage';

const { Header, Content, Footer } = Layout;

const StyledLayout = styled(Layout)`
  min-height: 100vh;
  background: #fff;
`;

const StyledHeader = styled(Header)`
  position: fixed;
  z-index: 1000;
  width: 100%;
  padding: 0;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  display: flex;
  align-items: center;
`;

const StyledContent = styled(Content)`
  padding: 0;
  margin-top: 64px;
  min-height: calc(100vh - 64px - 70px);
`;

const StyledFooter = styled(Footer)`
  text-align: center;
  background: #f0f2f5;
  padding: 24px 50px;
  color: rgba(0, 0, 0, 0.45);
`;

const Logo = styled.div`
  float: left;
  margin-right: 24px;
  font-size: 20px;
  font-weight: bold;
  color: #1890ff;
  padding: 0 24px;
  
  a {
    color: inherit;
    text-decoration: none;
    
    &:hover {
      color: #40a9ff;
    }
  }
`;

const StyledMenu = styled(Menu)`
  flex: 1;
  border-bottom: none;
  
  .ant-menu-item {
    padding: 0 20px;
    
    &:hover {
      color: #1890ff;
    }
  }
`;

const LogoutButton = styled(Button)`
  margin-right: 24px;
  
  &:hover {
    color: #1890ff;
  }
`;

const ProtectedRoute = ({ children, requiredRole }) => {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    
    if (!token) {
        return <Navigate to="/" replace />;
    }
    
    if (requiredRole && userRole !== requiredRole) {
        return <Navigate to="/home" replace />;
    }
    
    return children;
};

const App = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const userRole = localStorage.getItem('userRole');
  const token = localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userRole');
    message.success('Вы вышли из аккаунта');
    navigate('/login');
  };

  return (
    <StyledLayout>
      <StyledHeader>
        <Logo>
          <Link to="/">Semantic Links</Link>
        </Logo>
        <StyledMenu mode="horizontal" selectedKeys={[location.pathname]}> 
          <Menu.Item key="/home" icon={<HomeOutlined />}>
            <Link to="/home">Главная</Link>
          </Menu.Item>
          {token ? (
            <>
              <Menu.Item key="/graph" icon={<ShareAltOutlined />}>
                <Link to="/graph">Граф связей</Link>
              </Menu.Item>
              <Menu.Item key="/search" icon={<SearchOutlined />}>
                <Link to="/search">AI-помощник</Link>
              </Menu.Item>
              {userRole !== 'teacher' && (
                <Menu.Item key="/saved" icon={<BookOutlined />}>
                  <Link to="/saved">Сохранённые термины</Link>
                </Menu.Item>
              )}
              {userRole === 'teacher' && (
                <Menu.Item key="/terms" icon={<EditOutlined />}>
                  <Link to="/terms">Управление терминами</Link>
                </Menu.Item>
              )}
              {token && (
                <Menu.Item key="/profile" icon={<UserOutlined />}>
                  <Link to="/profile">Личный кабинет</Link>
                </Menu.Item>
              )}
              <Menu.Item key="logout" style={{ float: 'right', marginLeft: 'auto' }}>
                <LogoutButton type="link" icon={<LogoutOutlined />} onClick={handleLogout}>
                  Выйти
                </LogoutButton>
              </Menu.Item>
            </>
          ) : (
            <Menu.Item key="login" style={{ float: 'right', marginLeft: 'auto' }}>
              <Button type="primary" icon={<UserOutlined />} onClick={() => navigate('/login')}>
                Войти
              </Button>
            </Menu.Item>
          )}
        </StyledMenu>
      </StyledHeader>
      
      <StyledContent>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          } />
          <Route path="/graph" element={
            <ProtectedRoute>
              <GraphView />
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
          <Route path="/terms" element={
            <ProtectedRoute requiredRole="teacher">
              <TermManagement />
            </ProtectedRoute>
          } />
          <Route path="/login" element={
            token ? <Navigate to="/home" replace /> : <AuthTabs />
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />
        </Routes>
      </StyledContent>
      
      <StyledFooter>
        SemanticLinks ©{new Date().getFullYear()} Created for Students
      </StyledFooter>
    </StyledLayout>
  );
};

export default App; 