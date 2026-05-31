import React, { useEffect, useState } from 'react';
import { Layout, Menu, Card, Col, Row, Statistic, message } from 'antd';
import { BookOutlined, LinkOutlined, DashboardOutlined, HistoryOutlined } from '@ant-design/icons';
import TermManagement from './TermManagement';

const { Header, Content, Sider } = Layout;

const TeacherDashboard = () => {
  const [userRole, setUserRole] = useState(null);
  const [selectedKey, setSelectedKey] = useState('1'); // Default to Overview
  // State for overview data
  const [overviewData, setOverviewData] = useState({
    totalTerms: 0,
    totalDisciplines: 0,
    termsWithoutLinks: 0,
    lastAdded: 'N/A',
    lastEdited: 'N/A',
    lastLinkCreated: 'N/A',
  });

  useEffect(() => {
    // Получаем роль пользователя при загрузке компонента
    const fetchUserRole = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/user/', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setUserRole(data.role);
        } else {
           // Handle non-ok response for user role
           console.error('Error fetching user role:', response.status);
           message.error('Ошибка при загрузке данных пользователя.');
        }
      } catch (error) {
        console.error('Error fetching user role:', error);
        message.error('Ошибка при загрузке данных пользователя.');
      }
    };

    fetchUserRole();

    // Fetch overview data from backend API
    const fetchOverviewData = async () => {
      try {
        // TODO: Replace with your actual API endpoints and adjust data parsing
        const [termsStatsRes, historyRes] = await Promise.all([
          fetch('http://127.0.0.1:8000/api/teacher/stats/', { // TODO: Replace with actual endpoint for teacher stats
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
          }),
          fetch('http://127.0.0.1:8000/api/teacher/history/', { // TODO: Replace with actual endpoint for teacher history
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
          }),
        ]);

        if (!termsStatsRes.ok) throw new Error('Failed to fetch terms stats');
        if (!historyRes.ok) throw new Error('Failed to fetch history');

        const termsStats = await termsStatsRes.json();
        const historyData = await historyRes.json();

        // TODO: Adjust based on your backend response structure
        setOverviewData({
          totalTerms: termsStats.total_terms || 0,
          totalDisciplines: termsStats.total_disciplines || 0,
          termsWithoutLinks: termsStats.terms_without_links || 0,
          lastAdded: historyData.last_added || 'N/A',
          lastEdited: historyData.last_edited || 'N/A',
          lastLinkCreated: historyData.last_link_created || 'N/A',
        });
      } catch (error) {
        console.error('Error fetching overview data:', error);
        message.error('Ошибка при загрузке данных обзора.');
      }
    };

    // Fetch overview data only if user is a teacher (or fetch and then check role)
    // For now, assuming fetch will handle permissions
    fetchOverviewData();

  }, []); // Depend on nothing to run once on mount

  // Если пользователь не преподаватель, не показываем панель
  if (userRole !== 'teacher') {
    return null;
  }

  const renderContent = () => {
    switch (selectedKey) {
      case '1':
        return (
          <div style={{ padding: '24px' }}>
            <Row gutter={[16, 16]}>
              {/* Мои термины Block */}
              <Col xs={24} sm={12} md={12} lg={8}>
                <Card title="Мои термины" bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: '8px' }}>
                  <Statistic title="Всего терминов" value={overviewData.totalTerms} />
                  <Statistic title="Всего дисциплин" value={overviewData.totalDisciplines} />
                  <Statistic title="Терминов без связей" value={overviewData.termsWithoutLinks} />
                </Card>
              </Col>

              {/* История активности Block */}
              <Col xs={24} sm={12} md={12} lg={16}>
                 <Card title="История активности" bordered={false} style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: '8px' }}>
                   <p>Последнее добавление: {overviewData.lastAdded !== 'N/A' ? new Date(overviewData.lastAdded).toLocaleString() : 'N/A'}</p>
                   <p>Последнее редактирование: {overviewData.lastEdited !== 'N/A' ? new Date(overviewData.lastEdited).toLocaleString() : 'N/A'}</p>
                   <p>Последнее создание связей: {overviewData.lastLinkCreated !== 'N/A' ? new Date(overviewData.lastLinkCreated).toLocaleString() : 'N/A'}</p>
                 </Card>
              </Col>
            </Row>
          </div>
        );
      case '2':
        return <TermManagement />;
      case '3':
        return (
          <div style={{ padding: '24px' }}>
            <h2>Управление связями</h2>
            <p>Здесь будет функционал для управления связями между терминами.</p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: '#fff', padding: 0 }}>
        <div style={{ padding: '0 24px' }}>
          <h1>Панель управления преподавателя</h1>
        </div>
      </Header>
      <Layout>
        <Sider width={200} style={{ background: '#fff' }}>
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            onClick={({ key }) => setSelectedKey(key)}
            style={{ height: '100%', borderRight: 0 }}
          >
             <Menu.Item key="1" icon={<DashboardOutlined />}>
               Обзор
             </Menu.Item>
            <Menu.Item key="2" icon={<BookOutlined />}>
              Управление терминами
            </Menu.Item>
            <Menu.Item key="3" icon={<LinkOutlined />}>
              Управление связями
            </Menu.Item>
          </Menu>
        </Sider>
        <Layout style={{ padding: '0 24px' }}>
          <Content style={{ margin: 0, minHeight: 280, background: '#fff' }}>
            {renderContent()}
          </Content>
        </Layout>
      </Layout>
    </Layout>
  );
};

export default TeacherDashboard; 