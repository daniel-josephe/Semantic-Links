import React, { useState, useEffect } from 'react';
import { List, Card, Button, message, Spin, Input, Row, Col, Tag, Select, DatePicker } from 'antd';
import { DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import { debounce } from 'lodash';
import moment from 'moment';
import { useNavigate } from 'react-router-dom';

const { Option } = Select;
const { RangePicker } = DatePicker;

const SavedTerms = () => {
  const navigate = useNavigate();
  const [terms, setTerms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [savedDateRange, setSavedDateRange] = useState(null);

  const [disciplines, setDisciplines] = useState([]);
  const [courses, setCourses] = useState([]);

  const fetchSavedTerms = async (searchQuery = '', disciplineId = null, courseId = null, statusFilter = null, savedAfter = null, savedBefore = null) => {
    try {
      setLoading(true);
      let url = 'http://127.0.0.1:8000/api/saved-terms/?';
      const params = new URLSearchParams();
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      if (disciplineId) {
        params.append('discipline', disciplineId);
      }
      if (courseId) {
        params.append('course', courseId);
      }
      if (statusFilter) {
        params.append('status', statusFilter);
      }
      if (savedAfter) {
        params.append('saved_after', savedAfter);
      }
      if (savedBefore) {
        params.append('saved_before', savedBefore);
      }
      url += params.toString();

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Ошибка при загрузке терминов');
      }

      const data = await response.json();
      console.log('Received data from /api/saved-terms/:', data);
      setTerms(data || []);
    } catch (error) {
      message.error('Ошибка при загрузке сохраненных терминов');
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedTerms();
    fetch('http://127.0.0.1:8000/api/disciplines/', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    }).then(res => res.json()).then(data => {
      if (Array.isArray(data)) setDisciplines(data);
    });

    fetch('http://127.0.0.1:8000/api/courses/', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    }).then(res => res.json()).then(data => {
      if (Array.isArray(data)) setCourses(data);
    });
  }, []);

  useEffect(() => {
    fetchSavedTerms(search, selectedDiscipline, selectedCourse, selectedStatus, savedDateRange ? savedDateRange[0]?.format('YYYY-MM-DD') : null, savedDateRange ? savedDateRange[1]?.format('YYYY-MM-DD') : null);
  }, [selectedDiscipline, selectedCourse, selectedStatus, savedDateRange]);

  const debouncedSearch = debounce((value, disciplineId, courseId, statusFilter, savedAfter, savedBefore) => {
    fetchSavedTerms(value, disciplineId, courseId, statusFilter, savedAfter, savedBefore);
  }, 500);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearch(value);
    debouncedSearch(value, selectedDiscipline, selectedCourse, selectedStatus, savedDateRange ? savedDateRange[0]?.format('YYYY-MM-DD') : null, savedDateRange ? savedDateRange[1]?.format('YYYY-MM-DD') : null);
  };

  const handleDisciplineChange = (value) => {
    setSelectedDiscipline(value);
  };

  const handleCourseChange = (value) => {
    setSelectedCourse(value);
  };

  const handleStatusChange = (value) => {
    setSelectedStatus(value);
  };

  const handleDateRangeChange = (dates) => {
    setSavedDateRange(dates);
  };

  const handleDelete = async (termId) => {
    try {
      const response = await fetch(`http://127.0.0.1:8000/api/saved-terms/${termId}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (!response.ok) {
        throw new Error('Ошибка при удалении');
      }

      message.success('Термин успешно удален');
      fetchSavedTerms();
    } catch (error) {
      message.error('Ошибка при удалении термина');
      console.error('Delete error:', error);
    }
  };

  const handleMarkAsStudied = async (termId) => {
    try {
      console.log('Marking term as studied:', termId);
      const response = await fetch(`http://127.0.0.1:8000/api/terms/${termId}/mark_viewed/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });

      if (!response.ok) {
        throw new Error('Ошибка при пометке термина как изученного');
      }

      console.log('Term marked as studied successfully');
      message.success('Термин отмечен как изученный');
      fetchSavedTerms(search, selectedDiscipline, selectedCourse, selectedStatus, savedDateRange ? savedDateRange[0]?.format('YYYY-MM-DD') : null, savedDateRange ? savedDateRange[1]?.format('YYYY-MM-DD') : null);
    } catch (error) {
      message.error('Ошибка при пометке термина как изученного');
      console.error('Mark as studied error:', error);
    }
  };

  const handleViewInGraph = (termId) => {
    console.log('Navigating to graph with term ID:', termId);
    navigate(`/graph?termId=${termId}`);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', marginTop: 50 }}>
        <Spin size="large" />
      </div>
    );
  }

  const style = document.createElement('style');
  style.innerHTML = `
    .discipline-modal-wrapper {
      pointer-events: none;
    }
    .discipline-modal-wrapper .ant-modal-content {
      pointer-events: auto;
    }
    .saved-term-card:hover {
      box-shadow: 0 8px 16px rgba(0,0,0,0.2);
    }
  `;
  document.head.appendChild(style);

  return (
    <div
      style={{
        padding: '32px 24px 40px 24px',
        maxWidth: 1100,
        margin: '0 auto',
        boxSizing: 'border-box',
        minHeight: '100vh',
        background: '#fff',
        overflowX: 'hidden'
      }}
    >
      <h2>Сохраненные термины</h2>
      <div style={{ marginBottom: 24 }}>
        <Row gutter={[16, 16]} justify="start" align="middle">
          {/* Поиск */}
          <Col xs={24} sm={12} md={8} lg={6}>
            <Input
              placeholder="Поиск по названию или определению"
              prefix={<SearchOutlined />}
              value={search}
              onChange={handleSearchChange}
              allowClear
            />
          </Col>
          {/* Фильтр по дисциплине */}
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="Фильтр по дисциплине"
              value={selectedDiscipline}
              onChange={handleDisciplineChange}
              allowClear
              style={{ width: '100%' }}
            >
              {disciplines.map(d => <Option key={d.id} value={d.id}>{d.name}</Option>)}
            </Select>
          </Col>
          {/* Фильтр по курсу */}
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="Фильтр по курсу"
              value={selectedCourse}
              onChange={handleCourseChange}
              allowClear
              style={{ width: '100%' }}
            >
              {courses.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
            </Select>
          </Col>
          {/* Фильтр по статусу изучения */}
          <Col xs={24} sm={12} md={8} lg={6}>
            <Select
              placeholder="Статус изучения"
              value={selectedStatus}
              onChange={handleStatusChange}
              allowClear
              style={{ width: '100%' }}
            >
              <Option value="viewed">Изучено</Option>
              <Option value="not_viewed">Не изучено</Option>
            </Select>
          </Col>
          {/* Фильтр по дате сохранения */}
          <Col xs={24} sm={12} md={8} lg={6}>
            <RangePicker
              placeholder={['Дата от', 'Дата до']}
              value={savedDateRange}
              onChange={handleDateRangeChange}
              style={{ width: '100%' }}
              allowClear
            />
          </Col>
        </Row>
      </div>
      {terms.length === 0 ? (
        <p>{search || selectedDiscipline || selectedCourse ? 'Нет терминов по вашему запросу' : 'У вас пока нет сохраненных терминов.'}</p>
      ) : (
        <List
          grid={{ gutter: 16, xs: 1, sm: 1, md: 2, lg: 2, xl: 3 }}
          dataSource={terms}
          renderItem={(item) => (
            <List.Item>
              <Card
                style={{
                  marginBottom: 16,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  borderRadius: 10,
                  transition: 'all 0.3s ease'
                }}
                hoverable
                bodyStyle={{ padding: '16px' }}
                className="saved-term-card"
              >
                <Row gutter={[16, 16]} align="middle">
                  {/* Левая секция: Информация о термине */}
                  <Col xs={24} sm={14} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
                    <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}><span style={{ marginRight: 8 }}></span>{item.term?.name}</h3>
                    <p style={{ color: '#555', marginBottom: 12 }}><strong>Определение:</strong> {item.term?.definition}</p>
                    <div style={{ marginTop: 8, marginBottom: 8 }}>
                      {item.term?.discipline?.name && <Tag color="blue">{item.term.discipline.name}</Tag>}
                      {item.term?.course?.name && <Tag color="green">{item.term.course.name}</Tag>}
                      {item.term?.specialty?.name && <Tag color="purple">{item.term.specialty.name}</Tag>}
                    </div>
                    <p style={{ fontSize: 12, color: '#888' }}>Сохранено: {item.saved_at ? new Date(item.saved_at).toLocaleDateString() : '-'}</p>
                  </Col>

                  {/* Правая секция: Кнопки действий */}
                  <Col xs={24} sm={10} style={{ height: '100%', display: 'flex', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                      <Button
                        type="primary"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleDelete(item.id)}
                        block
                      >
                        Удалить
                      </Button>
                      {
                        item.is_viewed ? (
                          <Button type="default" block disabled>
                            Изучено
                          </Button>
                        ) : (
                          <Button
                            type="default"
                            onClick={() => handleMarkAsStudied(item.term.id)}
                            block
                            style={{ whiteSpace: 'normal', height: 'auto' }}
                          >
                            Отметить как изучено
                          </Button>
                        )
                      }
                      <Button
                        type="default"
                        icon={<span style={{ marginRight: 8 }}>🗺</span>}
                        onClick={() => handleViewInGraph(item.term.id)}
                        block
                        style={{ whiteSpace: 'normal', height: 'auto', minHeight: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px 16px' }}
                      >
                        Показать в графе
                      </Button>
                    </div>
                  </Col>
                </Row>
              </Card>
            </List.Item>
          )}
        />
      )}
    </div>
  );
};

export default SavedTerms;