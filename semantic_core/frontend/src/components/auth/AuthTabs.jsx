import React, { useState } from 'react';
import { Tabs } from 'antd';
import Login from './Login';
import Register from './Register';

const AuthTabs = () => {
  const [activeKey, setActiveKey] = useState('login');
  return (
    <div style={{
      minHeight: '100vh', 
      display: 'flex', 
      justifyContent: 'center', 
      background: '#f5f5f5',
      paddingTop: '40px',
      paddingBottom: '40px',
    }}>
      <Tabs
        activeKey={activeKey}
        onChange={setActiveKey}
        centered
        size="large"
        style={{ width: 420 }}
        items={[{
          key: 'login',
          label: 'Авторизация',
          children: <Login />,
        }, {
          key: 'register',
          label: 'Регистрация',
          children: <Register />,
        }]}
      />
    </div>
  );
};

export default AuthTabs; 