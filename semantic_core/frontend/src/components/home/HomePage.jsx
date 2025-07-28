import React, { useState, useEffect } from 'react';
import { Typography, Card, Row, Col, Button, Space, Statistic, Divider } from 'antd';
import { 
  BookOutlined, 
  TeamOutlined, 
  LinkOutlined, 
  SearchOutlined,
  ArrowRightOutlined,
  RocketOutlined,
  BulbOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
  ExportOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';

const { Title, Paragraph } = Typography;

const gradientAnimation = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

const HeroSection = styled.div`
  width: 100%;
  background: linear-gradient(-45deg, #1890ff, #722ed1, #52c41a, #fa8c16);
  background-size: 400% 400%;
  animation: ${gradientAnimation} 15s ease infinite;
  padding: 100px 0;
  color: white;
  text-align: center;
  margin-bottom: 0;
  overflow: hidden;
  border-radius: 0;
  box-shadow: none;
  z-index: 2;
  
  display: flex;
  flex-direction: column;
  justify-content: center;
`;

const HeroContent = styled.div`
  position: relative;
  z-index: 2;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  padding: 32px 32px;
`;

const FeatureCard = styled(Card)`
  height: 100%;
  transition: all 0.3s ease;
  border-radius: 12px;
  overflow: hidden;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 8px 24px rgba(0,0,0,0.12);
  }

  .ant-card-body {
    padding: 24px;
  }
`;

const IconWrapper = styled.div`
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  background: ${props => props.color}15;
  transition: all 0.3s ease;

  ${FeatureCard}:hover & {
    transform: scale(1.1);
  }
`;

const StatisticCard = styled(Card)`
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  }
`;

const BenefitsSection = styled.div`
  padding: 48px 0;
  background: #fafafa;
  margin: 48px 0;
`;

const BenefitItem = styled.div`
  text-align: center;
  padding: 24px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.04);
  transition: box-shadow 0.4s cubic-bezier(0.4,0,0.2,1), transform 0.4s cubic-bezier(0.4,0,0.2,1);
  margin-bottom: 16px;
  .anticon {
    font-size: 48px;
    color: #1890ff;
    margin-bottom: 16px;
  }
`;

const HomePage = () => {
  const navigate = useNavigate();
  const userRole = localStorage.getItem('userRole');
  const token = localStorage.getItem('token');
  const [stats, setStats] = useState({
    terms: 0,
    links: 0,
    users: 0
  });

  useEffect(() => {
    // Анимация счетчиков
    const duration = 2000;
    const steps = 50;
    const interval = duration / steps;

    const animateValue = (start, end, setter) => {
      let current = start;
      const increment = (end - start) / steps;
      
      const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
          current = end;
          clearInterval(timer);
        }
        setter(Math.round(current));
      }, interval);
    };

    animateValue(0, 1000, (value) => setStats(prev => ({ ...prev, terms: value })));
    animateValue(0, 2500, (value) => setStats(prev => ({ ...prev, links: value })));
    animateValue(0, 500, (value) => setStats(prev => ({ ...prev, users: value })));
  }, []);

  const features = [
    {
      icon: <LinkOutlined style={{ fontSize: 32, color: '#52c41a' }} />,
      title: 'Семантические связи',
      description: 'Визуализируйте связи между терминами в виде интерактивного графа.',
      color: '#52c41a',
      link: '/graph'
    },
    {
      icon: <SearchOutlined style={{ fontSize: 32, color: '#722ed1' }} />,
      title: 'Поиск и рекомендации',
      description: 'Находите нужные термины и получайте персонализированные рекомендации.',
      color: '#722ed1',
      link: '/search'
    },
    {
      icon: <ExportOutlined style={{ fontSize: 32, color: '#fa8c16' }} />,
      title: 'Экспорт и обмен',
      description: 'Экспортируйте графы и делитесь ими с коллегами или студентами.',
      color: '#fa8c16',
      link: '/graph'
    }
  ];

  const benefits = [
    {
      icon: <RocketOutlined />,
      title: 'Быстрый доступ',
      description: 'Мгновенный доступ к нужным терминам и их связям'
    },
    {
      icon: <BulbOutlined />,
      title: 'Интуитивный интерфейс',
      description: 'Простой и понятный интерфейс для работы с терминами'
    },
    {
      icon: <SafetyOutlined />,
      title: 'Надежное хранение',
      description: 'Безопасное хранение и защита ваших данных'
    },
    {
      icon: <ThunderboltOutlined />,
      title: 'Высокая производительность',
      description: 'Быстрая работа даже с большими объемами данных'
    }
  ];

  return (
    <>
      <HeroSection>
        <HeroContent>
          <Title level={1} style={{ color: 'white', marginBottom: 24 }}>
            Semantic Links
          </Title>
          <Paragraph style={{ fontSize: '20px', color: 'white', maxWidth: '800px', margin: '0 auto 32px' }}>
            Инновационная платформа для создания и визуализации семантических связей между терминами учебных дисциплин
          </Paragraph>
          <Button type="primary" size="large" style={{ marginRight: 16 }} onClick={() => navigate(token ? '/search' : '/login')}>
            Начать работу <ArrowRightOutlined />
          </Button>
          <Button type="default" size="large" onClick={() => navigate(token ? '/graph' : '/login')}>
            Перейти к семантическому графу
          </Button>
        </HeroContent>
      </HeroSection>

      <div
        style={{
          padding: '32px 24px 40px 24px',
          maxWidth: 1200,
          margin: '0 auto',
          boxSizing: 'border-box',
          minHeight: '100vh',
          background: '#fff',
          overflowX: 'clip'
        }}
      >
        <div style={{ maxWidth: 1000, margin: '0 auto 48px', padding: '0 24px' }}>
          <Row gutter={[32, 32]} justify="center">
            {features.map((feature, idx) => (
              <Col xs={24} sm={12} md={8} key={idx}>
                <FeatureCard hoverable onClick={() => navigate(token ? feature.link : '/login')} style={{ cursor: 'pointer' }}>
                  <IconWrapper color={feature.color}>
                    {feature.icon}
                  </IconWrapper>
                  <Title level={4} style={{ textAlign: 'center', marginBottom: 16 }}>{feature.title}</Title>
                  <Paragraph style={{ textAlign: 'center', color: '#666', marginBottom: 0 }}>{feature.description}</Paragraph>
                </FeatureCard>
              </Col>
            ))}
          </Row>
        </div>

        <BenefitsSection>
          <Row gutter={[32, 32]} justify="center">
            {benefits.map((benefit, idx) => (
              <Col xs={24} md={6} key={idx}>
                <BenefitItem>
                  {benefit.icon}
                  <Title level={5} style={{ marginTop: 16 }}>{benefit.title}</Title>
                  <Paragraph>{benefit.description}</Paragraph>
                </BenefitItem>
              </Col>
            ))}
          </Row>
        </BenefitsSection>
      </div>
    </>
  );
};

export default HomePage;