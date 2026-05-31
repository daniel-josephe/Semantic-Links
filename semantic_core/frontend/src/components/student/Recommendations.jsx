import React, { useState, useRef, useEffect } from 'react';
import { Card, Input, Button, List, Typography, message, Spin, Space, Select, Tooltip, Collapse, Tag } from 'antd';
import { SendOutlined, SaveOutlined, UserOutlined, RobotOutlined, BookOutlined, CheckOutlined, LinkOutlined, BranchesOutlined, SearchOutlined } from '@ant-design/icons';
import TermGraph from './TermGraph';

const BOTHUB_API_URL = 'https://bothub.chat/api/v2/openai/v1/chat/completions';
const BOTHUB_API_KEY = 'REMOVED_SECRET';
const API_PROCESS_SENTENCE = 'http://127.0.0.1:8000/api/process-sentence/';
const API_TERM_RELATIONS = 'http://127.0.0.1:8000/api/terms/';
const API_BOTHUB_PARSE_TERMS = 'http://127.0.0.1:8000/api/bothub/parse_terms/';
const API_BOTHUB_PARSE_COMMAND = 'http://127.0.0.1:8000/api/terms/bothub/parse_command/';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { Panel } = Collapse;

// Функция для получения ID пользователя из токена
const getUserId = () => {
  const token = localStorage.getItem('token');
  console.log('Token from localStorage:', token);
  if (!token) return null;
  
  try {
    // JWT токен состоит из трех частей, разделенных точками
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));

    const payload = JSON.parse(jsonPayload);
    console.log('Decoded token payload:', payload);
    return payload.user_id || null;
  } catch (e) {
    console.error('Error parsing token:', e);
    return null;
  }
};

// Функция для инициализации истории сообщений из localStorage по userId
const initialMessages = () => {
  const userId = getUserId();
  if (userId) {
    const key = `recommendations_messages_${userId}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [{ role: 'assistant', content: 'Здравствуйте! Я помогу вам с поиском определений для терминов. Напишите интересующий вас термин.' }];
      }
    }
  }
  return [{ role: 'assistant', content: 'Здравствуйте! Я помогу вам с поиском определений для терминов. Напишите интересующий вас термин.' }];
};

const Recommendations = () => {
  const [userId, setUserId] = useState(() => {
    const id = getUserId();
    console.log('Initial userId:', id);
    return id;
  });
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [foundTerms, setFoundTerms] = useState([]);
  const [savedTermIds, setSavedTermIds] = useState(new Set());
  const [mode, setMode] = useState('chat');
  const [termRelations, setTermRelations] = useState({});
  const chatEndRef = useRef(null);
  const [selectedTermForGraph, setSelectedTermForGraph] = useState(null);
  const [graphVisible, setGraphVisible] = useState(false);
  const [bothubTerms, setBothubTerms] = useState([]);
  const [userRole, setUserRole] = useState(null);
  const [disciplines, setDisciplines] = useState([]);
  const [courses, setCourses] = useState([]);
  const [specialties, setSpecialties] = useState([]);

  // Слушатель изменений localStorage
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'token') {
        const newUserId = getUserId();
        console.log('Token changed, new userId:', newUserId);
        setUserId(newUserId);
        // При смене пользователя — подгружаем его историю
        setMessages(initialMessages());
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Инициализация userRole при загрузке компонента
  useEffect(() => {
    const role = localStorage.getItem('userRole');
    console.log('Initial userRole from localStorage:', role); // Debug log
    setUserRole(role);
  }, [userId]); // Зависимость от userId, чтобы обновить роль при смене пользователя

  // Сохраняем историю сообщений в localStorage при изменении messages
  useEffect(() => {
    if (userId) {
      const key = `recommendations_messages_${userId}`;
      console.log('Saving history for userId:', userId);
      console.log('Messages to save:', JSON.stringify(messages, null, 2));
      try {
        localStorage.setItem(key, JSON.stringify(messages));
        // Проверяем, что данные действительно сохранились
        const saved = localStorage.getItem(key);
        console.log('Verification - saved data:', saved);
        if (!saved) {
          console.error('Failed to save messages to localStorage');
        }
      } catch (error) {
        console.error('Error saving to localStorage:', error);
      }
    }
  }, [messages, userId]);

  // Загружаем справочники дисциплин, курсов и специальностей при инициализации
  useEffect(() => {
    if (userRole === 'teacher') {
      fetch('http://127.0.0.1:8000/api/disciplines/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setDisciplines(data); });
      fetch('http://127.0.0.1:8000/api/courses/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setCourses(data); });
      fetch('http://127.0.0.1:8000/api/specialties/', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
        .then(res => res.json())
        .then(data => { if (Array.isArray(data)) setSpecialties(data); });
    }
  }, [userRole]);

  const scrollToBottom = () => {
    setTimeout(() => {
      if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const getTermsPrompt = (topic) => {
    return `Верни список терминов по теме "${topic}". 
    Формат ответа: только термины, разделенные запятыми, без пояснений.
    Пример: Термин1, Термин2, Термин3`;
  };

  const fetchTermRelations = async (termId) => {
    try {
      const response = await fetch(`${API_TERM_RELATIONS}${termId}/relations/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (!response.ok) throw new Error('Ошибка при получении связей');
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Ошибка при получении связей термина:', error);
      return null;
    }
  };

  const handleSend = async () => {
    const question = input.trim();
    if (!question) return;
    
    // Добавляем сообщение пользователя
    const newMessages = [...messages, { role: 'user', content: question }];
    console.log('Adding user message:', question);
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    setFoundTerms([]);
    setTermRelations({});
    
    try {
      const prompt = mode === 'terms' ? getTermsPrompt(question) : question;
      
      const response = await fetch(BOTHUB_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${BOTHUB_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4',
          messages: [
            { 
              role: 'system', 
              content: mode === 'terms' 
                ? 'Ты — помощник для поиска терминов. Возвращай только список терминов, разделённых запятыми, без пояснений.'
                : 'Ты — помощник для студентов. Отвечай кратко и по существу.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 150
        })
      });

      if (!response.ok) throw new Error('Ошибка AI-сервиса');
      const data = await response.json();
      const aiText = data.choices?.[0]?.message?.content || '';
      console.log('Adding AI response:', aiText);
      setMessages(prev => [...prev, { role: 'assistant', content: aiText }]);

      if (mode === 'terms') {
        let terms = aiText.split(/,|\n/).map(t => t.trim()).filter(Boolean);
        if (terms.length > 0) {
          const filterRes = await fetch(API_PROCESS_SENTENCE, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ sentence: terms.join(', ') })
          });
          if (!filterRes.ok) throw new Error('Ошибка фильтрации терминов');
          const filtered = await filterRes.json();
          setFoundTerms(filtered.terms || []);

          // Получаем связи для каждого термина
          const relations = {};
          for (const term of filtered.terms) {
            const termRelations = await fetchTermRelations(term.id);
            if (termRelations) {
              relations[term.id] = termRelations;
            }
          }
          setTermRelations(relations);
        }
      }
    } catch (error) {
      message.error('Ошибка AI-поиска: ' + (error.message || ''));
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleSave = async (termId) => {
    try {
      const response = await fetch('http://127.0.0.1:8000/api/saved-terms/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ term_id: termId })
      });
      
      if (!response.ok) {
        if (response.status === 400) {
          message.info('Этот термин уже сохранён');
        } else {
          throw new Error('Ошибка при сохранении');
        }
        return;
      }

      setSavedTermIds(prev => new Set([...prev, termId]));
      message.success('Термин успешно сохранён');
    } catch (error) {
      message.error('Ошибка при сохранении термина: ' + error.message);
    }
  };

  const handleBothubParse = async () => {
    const text = input.trim();
    if (!text) return;
    
    // Add user message to history
    const newUserMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    setLoading(true);
    setBothubTerms([]); // Clear previous bothub terms

    // Add initial assistant message (processing)
    const initialAssistantMessage = { role: 'assistant', content: 'Обрабатываю запрос, секундочку...' };
    setMessages(prev => [...prev, initialAssistantMessage]);
    
    try {
      const response = await fetch(API_BOTHUB_PARSE_TERMS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ text })
      });
      if (!response.ok) throw new Error('Ошибка поиска терминов в базе');
      const data = await response.json();
      const foundTerms = data.found_terms || [];
      setBothubTerms(foundTerms); // Set the found terms state

      // Формируем понятный текстовый ответ
      let assistantResponseText = '';
      if (foundTerms.length > 0) {
        assistantResponseText = 'Найденные термины и их связи:\n\n';
        foundTerms.forEach(term => {
          assistantResponseText += `• ${term.name}\n`;
          if (term.relations && term.relations.length > 0) {
            assistantResponseText += '  Связанные термины:\n';
            term.relations.forEach(rel => {
              const direction = rel.direction === 'out' ? '→' : '←';
              assistantResponseText += `    - ${rel.name} (${direction})\n`;
            });
          } else {
            assistantResponseText += '  Нет связанных терминов.\n';
          }
          assistantResponseText += '\n';
        });
      } else {
        assistantResponseText = 'Не найдено терминов по вашему запросу в базе.';
      }

      // Update the last assistant message with the formatted response
      setMessages(prev => {
        const lastMessageIndex = prev.length - 1;
        if (lastMessageIndex >= 0 && prev[lastMessageIndex].role === 'assistant') {
          const updatedMessages = [...prev];
          updatedMessages[lastMessageIndex] = { ...updatedMessages[lastMessageIndex], content: assistantResponseText };
          return updatedMessages;
        } else {
          // Fallback: add a new message if the last one wasn't from the assistant
          return [...prev, { role: 'assistant', content: assistantResponseText }];
        }
      });

    } catch (error) {
      message.error('Ошибка поиска терминов: ' + (error.message || ''));
      // Update the last assistant message with the error
      setMessages(prev => {
        const lastMessageIndex = prev.length - 1;
        if (lastMessageIndex >= 0 && prev[lastMessageIndex].role === 'assistant') {
          const updatedMessages = [...prev];
          updatedMessages[lastMessageIndex] = { ...updatedMessages[lastMessageIndex], content: 'Ошибка при обработке запроса.' };
          return updatedMessages;
        } else {
          // Fallback: add a new error message
          return [...prev, { role: 'assistant', content: 'Ошибка при обработке запроса.' }];
        }
      });
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleClearHistory = () => {
    setMessages([{ role: 'assistant', content: 'Здравствуйте! Я помогу вам с поиском определений для терминов. Напишите интересующий вас термин.' }]);
    if (userId) {
      const key = `recommendations_messages_${userId}`;
      localStorage.removeItem(key);
    }
  };

  const renderTermCard = (term) => {
    const relations = termRelations[term.id] || [];
    const hasRelations = relations.length > 0;
    const hasSource = term.source || term.guimc_source;

    // Группируем связанные термины по типу связи
    const groupedRelations = relations.reduce((acc, relation) => {
        const linkType = relation.link_type || 'related';
        if (!acc[linkType]) {
            acc[linkType] = [];
        }
        acc[linkType].push(relation);
        return acc;
    }, {});

    const getLinkTypeColor = (type) => {
        switch(type) {
            case 'synonym': return 'green';
            case 'antonym': return 'red';
            case 'example': return 'blue';
            default: return 'default';
        }
    };

    return (
      <Card 
        size="small" 
        style={{ marginBottom: 8 }}
        hoverable={false}
        title={
          <Space>
            <Text strong>{term.name}</Text>
            {hasSource && (
              <Tag color="blue" icon={<LinkOutlined />}>
                {term.source || 'ГУИМЦ'}
              </Tag>
            )}
          </Space>
        }
        extra={
          <Space>
            {hasRelations && (
              <Tooltip title="Показать связи">
                <Button 
                  icon={<BranchesOutlined />} 
                  onClick={() => {
                    setSelectedTermForGraph(term.id);
                    setGraphVisible(true);
                  }}
                >
                  Связи
                </Button>
              </Tooltip>
            )}
            {savedTermIds.has(term.id) ? (
              <Tooltip title="Термин уже сохранён">
                <Button 
                  type="text" 
                  icon={<CheckOutlined style={{ color: '#52c41a' }} />} 
                  disabled
                >
                  Сохранено
                </Button>
              </Tooltip>
            ) : (
              <Tooltip title="Сохранить термин">
                <Button 
                  icon={<SaveOutlined />} 
                  onClick={() => handleSave(term.id)}
                >
                  Сохранить
                </Button>
              </Tooltip>
            )}
          </Space>
        }
      >
        {hasRelations && (
          <Collapse ghost>
            <Panel 
              header={
                <Space>
                  <BranchesOutlined />
                  <Text>Связанные термины ({relations.length})</Text>
                </Space>
              } 
              key="relations"
            >
              {Object.entries(groupedRelations).map(([linkType, terms]) => (
                <div key={linkType} style={{ marginBottom: 16 }}>
                  <Tag color={getLinkTypeColor(linkType)} style={{ marginBottom: 8 }}>
                    {linkType === 'related' ? 'Связанные термины' : 
                     linkType === 'synonym' ? 'Синонимы' : 
                     linkType === 'antonym' ? 'Антонимы' : 
                     linkType === 'example' ? 'Примеры' : linkType}
                  </Tag>
                  <List
                    size="small"
                    dataSource={terms}
                    renderItem={relatedTerm => (
                      <List.Item>
                        <Space>
                          <Text>{relatedTerm.name}</Text>
                          <Space size="small">
                            {!savedTermIds.has(relatedTerm.id) && (
                              <Button 
                                size="small" 
                                icon={<SaveOutlined />} 
                                onClick={() => handleSave(relatedTerm.id)}
                              >
                                Сохранить
                              </Button>
                            )}
                            <Button
                              size="small"
                              icon={<SearchOutlined />}
                              onClick={() => {
                                // Здесь можно добавить логику для поиска связанных терминов
                                message.info('Поиск связанных терминов в разработке');
                              }}
                            >
                              Поиск
                            </Button>
                          </Space>
                        </Space>
                      </List.Item>
                    )}
                  />
                </div>
              ))}
            </Panel>
          </Collapse>
        )}
      </Card>
    );
  };

  // Проверка: есть ли связанные термины хотя бы у одного найденного термина
  const hasAnyRelations = Object.values(termRelations).some(arr => Array.isArray(arr) && arr.length > 0);
  const shouldShowTermsBlock = foundTerms.length > 0 || hasAnyRelations;

  // Новый рендер для режима bothub
  const getBothubLinkTypeLabel = (type) => {
    switch(type) {
      case 'related': return 'Связанные термины';
      case 'synonym': return 'Синонимы';
      case 'antonym': return 'Антонимы';
      case 'example': return 'Примеры';
      case 'part_of': return 'Часть';
      case 'uses': return 'Использует';
      case 'cause': return 'Причина';
      case 'effect': return 'Следствие';
      default: return type;
    }
  };

  const renderBothubTermCard = (term) => (
    <Card
      size="small"
      style={{ marginBottom: 12 }}
      hoverable={false}
      title={<Text strong>{term.name}</Text>}
    >
      {term.relations.length === 0 ? (
        <Text type="secondary">Нет связанных терминов</Text>
      ) : (
        <List
          size="small"
          header={<Text>Связанные термины ({term.relations.length})</Text>}
          dataSource={term.relations}
          renderItem={rel => (
            <List.Item>
              <Space>
                <Tag color="blue">{getBothubLinkTypeLabel(rel.link_type)}</Tag>
                <Text>{rel.name}</Text>
                <Text type="secondary">({rel.direction === 'out' ? '→' : '←'})</Text>
                {!savedTermIds.has(rel.id) ? (
                  <Button
                    size="small"
                    icon={<SaveOutlined />}
                    onClick={() => handleSave(rel.id)}
                  >
                    Сохранить
                  </Button>
                ) : (
                  <Button
                    size="small"
                    type="text"
                    icon={<CheckOutlined style={{ color: '#52c41a' }} />}
                    disabled
                  >
                    Сохранено
                  </Button>
                )}
              </Space>
            </List.Item>
          )}
        />
      )}
    </Card>
  );

  // --- Функция для поиска по частичному совпадению и с опечатками ---
  function findBestMatch(input, options) {
    if (!input || !options || options.length === 0) return null;
    const norm = s => s.trim().toLowerCase();
    const inputNorm = norm(input);
    // 1. Точное совпадение
    let found = options.find(opt => norm(opt.name) === inputNorm);
    if (found) return found;
    // 2. Вхождение подстроки
    found = options.find(opt => norm(opt.name).includes(inputNorm));
    if (found) return found;
    // 3. Левенштейн <= 2
    function levenshtein(a, b) {
      const m = a.length, n = b.length;
      const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
      for (let i = 0; i <= m; i++) dp[i][0] = i;
      for (let j = 0; j <= n; j++) dp[0][j] = j;
      for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
          if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
          else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
      }
      return dp[m][n];
    }
    let minDist = 3, best = null;
    for (const opt of options) {
      const dist = levenshtein(inputNorm, norm(opt.name));
      if (dist < minDist) {
        minDist = dist;
        best = opt;
      }
    }
    return best;
  }

  // --- В handleEditorCommand ---
  const handleEditorCommand = async () => {
    const command = input.trim();
    if (!command) return;
    setLoading(true);
    setMessages(prev => [...prev, { role: 'user', content: command }]);
    setInput('');

    // Сначала пробуем распознать команду через bothub
    try {
      const bothubResponse = await fetch(API_BOTHUB_PARSE_COMMAND, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ text: command })
      });

      if (bothubResponse.ok) {
        const bothubData = await bothubResponse.json();
        if (bothubData.command) {
          // Если bothub распознал команду, используем её
          command = bothubData.command;
          // Добавляем сообщение о распознанной команде
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `Распознана команда: ${command}`
          }]);
        }
      }
    } catch (error) {
      console.error('Ошибка при распознавании команды:', error);
    }

    // Парсинг команды создания термина
    const createRegex = /^Создай термин: (.+?); (.+?); (.+?); (.+?); (.+)$/i;
    const matchCreate = command.match(createRegex);
    if (matchCreate) {
      const [, name, definition, disciplineName, courseName, specialtyName] = matchCreate;
      // Проверка обязательных полей
      if (!name || !definition || !disciplineName || !courseName || !specialtyName) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Ошибка: не указаны дисциплина, курс или специальность.'
        }]);
        setLoading(false);
        return;
      }
      // Поиск id по названию (с частичным совпадением и опечатками)
      const discipline = findBestMatch(disciplineName, disciplines);
      const course = findBestMatch(courseName, courses);
      const specialty = findBestMatch(specialtyName, specialties);
      if (!discipline) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: дисциплина '${disciplineName}' не найдена. Доступные: ${disciplines.map(d => d.name).join(', ')}` }]);
        setLoading(false);
        return;
      }
      if (!course) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: курс '${courseName}' не найден. Доступные: ${courses.map(c => c.name).join(', ')}` }]);
        setLoading(false);
        return;
      }
      if (!specialty) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: специальность '${specialtyName}' не найдена. Доступные: ${specialties.map(s => s.name).join(', ')}` }]);
        setLoading(false);
        return;
      }
      try {
        const response = await fetch('http://127.0.0.1:8000/api/terms/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            name: name.trim(),
            definition: definition.trim(),
            discipline_id: discipline.id,
            course_id: course.id,
            specialty_id: specialty.id
          })
        });
        if (response.ok) {
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `Термин '${name.trim()}' успешно создан.`
          }]);
        } else {
          const data = await response.json();
          setMessages(prev => [...prev, {
            role: 'assistant',
            content: `Ошибка: ${data.detail || data.error || 'Не удалось создать термин.'}`
          }]);
        }
      } catch (error) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: `Ошибка: ${error.message}`
        }]);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
      return;
    }

    // Парсинг команды удаления термина
    const deleteRegex = /^Удали термин: (.+)$/i;
    const matchDelete = command.match(deleteRegex);
    if (matchDelete) {
      const termName = matchDelete[1].trim();
      // Поиск термина по названию (с частичным совпадением и опечатками)
      let term = null;
      try {
        // Получаем все термины преподавателя
        const res = await fetch('http://127.0.0.1:8000/api/terms/', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const allTerms = await res.json();
        // Фильтруем только созданные этим преподавателем
        const myTerms = allTerms.filter(t => t.created_by && (t.created_by.id === userId || t.created_by === userId));
        term = findBestMatch(termName, myTerms);
        if (!term) {
          setMessages(prev => [...prev, { role: 'assistant', content: `Не найден термин '${termName}' или у вас нет прав на удаление.` }]);
          setLoading(false);
          return;
        }
        // Удаляем термин
        const delRes = await fetch(`http://127.0.0.1:8000/api/terms/${term.id}/`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        if (delRes.ok) {
          setMessages(prev => [...prev, { role: 'assistant', content: `Термин '${term.name}' успешно удалён.` }]);
        } else {
          setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка удаления термина.` }]);
        }
      } catch (error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: ${error.message}` }]);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
      return;
    }

    // Парсинг команды изменения определения
    const editDefRegex = /^Измени определение для: (.+?) ?→ ?(.+)$/i;
    const matchEditDef = command.match(editDefRegex);
    if (matchEditDef) {
      const termName = matchEditDef[1].trim();
      const newDef = matchEditDef[2].trim();
      let term = null;
      try {
        // Получаем все термины преподавателя
        const res = await fetch('http://127.0.0.1:8000/api/terms/', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const allTerms = await res.json();
        const myTerms = allTerms.filter(t => t.created_by && (t.created_by.id === userId || t.created_by === userId));
        term = findBestMatch(termName, myTerms);
        if (!term) {
          setMessages(prev => [...prev, { role: 'assistant', content: `Не найден термин '${termName}' или у вас нет прав на редактирование.` }]);
          setLoading(false);
          return;
        }
        // PATCH-запрос на изменение определения с обязательными полями
        const patchRes = await fetch(`http://127.0.0.1:8000/api/terms/${term.id}/`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            definition: newDef,
            discipline_id: term.discipline?.id || term.discipline_id || null,
            course_id: term.course?.id || term.course_id || null,
            specialty_id: term.specialty?.id || term.specialty_id || null
          })
        });
        if (patchRes.ok) {
          setMessages(prev => [...prev, { role: 'assistant', content: `Определение для термина '${term.name}' успешно изменено.` }]);
        } else {
          setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка изменения определения.` }]);
        }
      } catch (error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: ${error.message}` }]);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
      return;
    }

    // Новый синтаксис: Создай связь тип Термин1 с Термин2
    const linkAltRegex = /^Создай связь (\S+) (.+?) с (.+)$/i;
    const matchLinkAlt = command.match(linkAltRegex);
    
    // Альтернативный синтаксис: Создай связь: Термин1 —тип→ Термин2
    const linkArrowRegex = /^Создай связь: (.+?) —(\S+)→ (.+)$/i;
    const matchLinkArrow = command.match(linkArrowRegex);
    
    if (matchLinkAlt || matchLinkArrow) {
      let linkTypeRaw, term1Name, term2Name;
      
      if (matchLinkAlt) {
        linkTypeRaw = matchLinkAlt[1].trim().toLowerCase();
        term1Name = matchLinkAlt[2].trim();
        term2Name = matchLinkAlt[3].trim();
      } else {
        term1Name = matchLinkArrow[1].trim();
        linkTypeRaw = matchLinkArrow[2].trim().toLowerCase();
        term2Name = matchLinkArrow[3].trim();
      }

      // Маппинг типа связи на backend-значение
      const linkTypeMap = {
        'часть': 'part_of',
        'причина': 'cause',
        'следствие': 'effect',
        'использует': 'uses',
        'пример': 'example',
        'синоним': 'synonym',
        'антоним': 'antonym',
        'связан': 'related',
        'related': 'related',
        'part_of': 'part_of',
        'cause': 'cause',
        'effect': 'effect',
        'uses': 'uses',
        'example': 'example',
        'synonym': 'synonym',
        'antonym': 'antonym'
      };
      const linkType = linkTypeMap[linkTypeRaw] || linkTypeRaw;
      try {
        // Получаем все термины
        const res = await fetch('http://127.0.0.1:8000/api/terms/', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const allTerms = await res.json();
        const term1 = findBestMatch(term1Name, allTerms);
        const term2 = findBestMatch(term2Name, allTerms);
        if (!term1 || !term2) {
          setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: один из терминов не найден. Проверьте названия.` }]);
          setLoading(false);
          return;
        }
        // POST-запрос на создание связи
        const linkRes = await fetch('http://127.0.0.1:8000/api/links/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            source_id: term1.id,
            target_id: term2.id,
            link_type: linkType
          })
        });
        if (linkRes.ok) {
          setMessages(prev => [...prev, { role: 'assistant', content: `Связь '${term1.name}' —${linkType}→ '${term2.name}' успешно создана.` }]);
        } else {
          const data = await linkRes.json();
          let errorMsg = '';
          if (data.non_field_errors && Array.isArray(data.non_field_errors)) {
            let errText = data.non_field_errors.map(e => {
              if (typeof e === 'string') return e;
              if (e && typeof e === 'object' && 'string' in e) return e.string;
              if (e && typeof e.toString === 'function') return e.toString();
              try { return JSON.stringify(e); } catch { return String(e); }
            }).join(' ');
            if (errText.includes('Такая связь уже существует')) {
              errorMsg = 'Такая связь уже существует.';
            } else {
              // Убираем фигурные скобки и ErrorDetail
              errorMsg = errText.replace(/\{[^}]*\}/g, '').replace(/ErrorDetail\(string='([^']+)', code='[^']+'\)/g, '$1').trim();
            }
          } else {
            errorMsg = data.detail || data.error || 'Не удалось создать связь.';
          }
          setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка создания связи: ${errorMsg}` }]);
        }
      } catch (error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Ошибка: ${error.message}` }]);
      } finally {
        setLoading(false);
        scrollToBottom();
      }
      return;
    }

    // Если команда не распознана
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: 'Команда не распознана. Используйте примеры выше или проверьте ввод.'
    }]);
    setLoading(false);
    scrollToBottom();
  };

  return (
    <div style={{ maxWidth: 800, margin: '48px auto 0 auto' }}>
      <Card style={{ minHeight: 500, boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
        <Title level={3} style={{ textAlign: 'center' }}>AI-помощник</Title>
        
        <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'center' }}>
          <Select 
            value={mode} 
            onChange={setMode}
            style={{ width: 250 }}
          >
            <Option value="chat">Обычный чат</Option>
            <Option value="bothub">Поиск терминов</Option>
            {userRole === 'teacher' && (
              <Option value="editor">Редактор терминов</Option>
            )}
          </Select>
          <Button onClick={handleClearHistory} danger type="default">
            Очистить историю
          </Button>
        </Space>

        {/* Подсказка и статус для режима редактора терминов */}
        {mode === 'editor' && userRole === 'teacher' && (
          <Card style={{ marginBottom: 16, background: '#f6ffed', border: '1px solid #b7eb8f' }}>
            <Title level={5} style={{ marginBottom: 8 }}>Доступные команды:</Title>
            <Title level={5} style={{ marginBottom: 8 }}>Используйте точный формат:</Title>
            <ul style={{ marginLeft: 16, marginBottom: 8 }}>
              <li>Создай термин: <i>название; определение; дисциплина; курс; специальность</i></li>
              <li>Удали термин: <i>название</i></li>
              <li>Измени определение для: <i>название → новое определение</i></li>
              <li>Создай связь: <i>Термин1 —тип→ Термин2</i> или <i>Создай связь тип Термин1 с Термин2</i></li>
            </ul>
          </Card>
        )}
        {mode === 'editor' && userRole !== 'teacher' && (
          <Card style={{ marginBottom: 16, background: '#fff1f0', border: '1px solid #ffa39e' }}>
            <Text type="danger">Доступ к редактору терминов разрешён только преподавателям.</Text>
          </Card>
        )}

        <div style={{ maxHeight: 320, overflowY: 'auto', marginBottom: 16, padding: 8, background: '#fafbfc', borderRadius: 8, border: '1px solid #f0f0f0' }}>
          {messages.map((msg, idx) => (
            <div key={idx} style={{ marginBottom: 10, display: 'flex', alignItems: 'flex-start' }}>
              {msg.role === 'user' ? 
                <UserOutlined style={{ fontSize: 20, marginRight: 8, color: '#1890ff' }} /> : 
                <RobotOutlined style={{ fontSize: 20, marginRight: 8, color: '#52c41a' }} />
              }
              <div style={{ 
                background: msg.role === 'user' ? '#e6f7ff' : '#f6ffed', 
                padding: 10, 
                borderRadius: 8, 
                maxWidth: 450 
              }}>
                <Text>{msg.content}</Text>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <Input.Group compact>
          <Input
            style={{ width: 'calc(100% - 60px)' }}
            placeholder={
              mode === 'bothub' ? "Введите предложение с терминами..." :
              mode === 'editor' ? "Введите команду для редактора терминов..." :
              "Введите вопрос..."
            }
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (loading) return;
                if (mode === 'bothub') handleBothubParse();
                else if (mode === 'editor' && userRole === 'teacher') handleEditorCommand();
                else if (mode === 'chat') handleSend();
              }
            }}
            disabled={loading || (mode === 'editor' && userRole !== 'teacher')}
            autoFocus
          />
          <Button 
            type="primary" 
            icon={<SendOutlined />} 
            onClick={() => {
              if (loading) return;
              if (mode === 'bothub') handleBothubParse();
              else if (mode === 'editor' && userRole === 'teacher') handleEditorCommand();
              else if (mode === 'chat') handleSend();
            }} 
            loading={loading} 
            disabled={!input.trim() || (mode === 'editor' && userRole !== 'teacher')}
          >
            Отправить
          </Button>
        </Input.Group>

        {loading && <div style={{ textAlign: 'center', marginTop: 16 }}><Spin /></div>}
      </Card>

      {/* Новый блок для найденных и связанных терминов через bothub_parse_terms */}
      {mode === 'bothub' && bothubTerms.length > 0 && (
        <Card style={{ marginTop: 32, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <Title level={4}>
            <BookOutlined style={{ marginRight: 8 }} />
            Найденные термины и их связи
          </Title>
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {bothubTerms.map(term => renderBothubTermCard(term))}
          </div>
        </Card>
      )}

      {/* Старый блок для найденных терминов (AI/terms) */}
      {mode !== 'bothub' && shouldShowTermsBlock && (
        <Card style={{ marginTop: 32, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <Title level={4}>
            <BookOutlined style={{ marginRight: 8 }} />
            Найденные и связанные термины
          </Title>
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {foundTerms.length > 0 ? (
              foundTerms.map(term => renderTermCard(term))
            ) : (
              <Text type="secondary">Нет терминов из базы по вашему запросу.</Text>
            )}
          </div>
        </Card>
      )}

      <TermGraph 
        visible={graphVisible}
        onClose={() => setGraphVisible(false)}
        termId={selectedTermForGraph}
      />
    </div>
  );
};

export default Recommendations;