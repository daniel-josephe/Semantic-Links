import React from 'react';
import { Typography, Button, Row, Col, Card } from 'antd';
import { BookOutlined, TeamOutlined, RocketOutlined } from '@ant-design/icons';
import styled from 'styled-components';
import { useNavigate } from 'react-router-dom';

const { Title, Paragraph } = Typography;

const HeroSection = styled.div`
  background: linear-gradient(135deg, #1890ff 0%, #722ed1 100%);
  padding: 100px 0;
  color: white;
  text-align: center;
  margin-bottom: 64px;
  width: 100vw;
  position: relative;
  left: 50%;
  right: 50%;
  margin-left: -50vw;
  margin-right: -50vw;
  border-radius: 0;
  box-shadow: 0 8px 32px rgba(0,0,0,0.10);
`;

const FeatureCard = styled(Card)`
  height: 100%;
  text-align: center;
  transition: all 0.3s;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  }
`;

const IconWrapper = styled.div`
  font-size: 48px;
  margin-bottom: 24px;
  color: #1890ff;
`;

const HomePage = () => {
  const navigate = useNavigate();

  return (
    <div>
      <HeroSection>
        <Title level={1} style={{ color: 'white', marginBottom: 24 }}>
          Semantic Links
        </Title>
        <Paragraph style={{ fontSize: '20px', color: 'white', maxWidth: '800px', margin: '0 auto 32px' }}>
          Инновационная платформа для изучения терминов и их взаимосвязей в образовательном процессе
        </Paragraph>
        <Button type="primary" size="large" onClick={() => navigate('/login')}>
          Начать обучение
        </Button>
      </HeroSection>

      <div style={{ padding: '0 50px', marginBottom: 64 }}>
        <Row gutter={[32, 32]}>
          <Col xs={24} md={8}>
            <FeatureCard>
              <IconWrapper>
                <BookOutlined />
              </IconWrapper>
              <Title level={3}>Умное обучение</Title>
              <Paragraph>
                Изучайте термины в контексте их взаимосвязей, что делает процесс обучения более эффективным и понятным
              </Paragraph>
            </FeatureCard>
          </Col>
          <Col xs={24} md={8}>
            <FeatureCard>
              <IconWrapper>
                <TeamOutlined />
              </IconWrapper>
              <Title level={3}>Персонализация</Title>
              <Paragraph>
                Получайте рекомендации на основе ваших интересов и уровня подготовки
              </Paragraph>
            </FeatureCard>
          </Col>
          <Col xs={24} md={8}>
            <FeatureCard>
              <IconWrapper>
                <RocketOutlined />
              </IconWrapper>
              <Title level={3}>Визуализация</Title>
              <Paragraph>
                Интерактивные графы связей помогают лучше понять структуру предмета
              </Paragraph>
            </FeatureCard>
          </Col>
        </Row>
      </div>
    </div>
  );
};

export default HomePage;