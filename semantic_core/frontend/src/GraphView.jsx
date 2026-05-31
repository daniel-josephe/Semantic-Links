import React, { useEffect, useRef, useState } from "react";
import { Network } from "vis-network";
import { DataSet } from "vis-data";
import { Card, Spin, Typography, Drawer, Button, Space, message, Tag, Select, Modal, Form, Checkbox } from "antd";
import { InfoCircleOutlined, SaveOutlined, ArrowLeftOutlined, CloseOutlined, EditOutlined } from "@ant-design/icons";
import "vis-network/styles/vis-network.css";
import { EyeOutlined } from "@ant-design/icons"; // добавить импорт
import html2canvas from "html2canvas";
import { useLocation } from 'react-router-dom';
const { Title, Paragraph } = Typography;
const API_BASE = "http://127.0.0.1:8000/api";
const { Option } = Select;

const style = document.createElement('style');
style.innerHTML = `
  .discipline-modal-wrapper {
    pointer-events: none;
  }
  .discipline-modal-wrapper .ant-modal-content {
    pointer-events: auto;
  }
`;
document.head.appendChild(style);

// Цвета для типов связей
const LINK_TYPE_COLORS = {
  related: "#7fff7f", // зелёный
  synonym: "#7fdbff", // голубой
  antonym: "#ff7f7f", // красный
  part_of: "#b97fff", // фиолетовый
  example: "#ffb347", // оранжевый
  uses: "#3498db", // синий
  cause: "#ffe066", // жёлтый
  effect: "#ff66b2", // розовый
  default: "#888888"
};

// Добавляю объект для русских названий типов связей
const LINK_TYPE_LABELS = {
  related: 'Связан',
  synonym: 'Синоним',
  antonym: 'Антоним',
  part_of: 'Часть',
  example: 'Пример',
  uses: 'Использует',
  cause: 'Причина',
  effect: 'Следствие',
};

// Цвета для одинаковых терминов
const DUPLICATE_TERM_COLORS = [
  '#1890ff', // синий
  '#52c41a', // зелёный
  '#722ed1', // фиолетовый
  '#fa8c16', // оранжевый
  '#ff4d4f', // красный
  '#13c2c2', // бирюзовый
  '#eb2f96', // розовый
  '#bfbfbf', // серый
];

const GraphView = () => {
  const location = useLocation();
  const graphRef = useRef(null);
  const networkRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [selectedTermDetails, setSelectedTermDetails] = useState(null);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [savedTerms, setSavedTerms] = useState([]);
  const [data, setData] = useState(null);
  const [disciplines, setDisciplines] = useState([]);
  const [courses, setCourses] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [selectedDiscipline, setSelectedDiscipline] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedSpecialty, setSelectedSpecialty] = useState(null);
  const [terms, setTerms] = useState([]);
  const [links, setLinks] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [selectedSource, setSelectedSource] = useState(null);
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [linkType, setLinkType] = useState('related');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [isViewingConnections, setIsViewingConnections] = useState(false);
  const [originalData, setOriginalData] = useState(null);
  const userRole = localStorage.getItem('userRole');
  const [nodePositions, setNodePositions] = useState({});
  const [disciplineModalVisible, setDisciplineModalVisible] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [isEditingTerm, setIsEditingTerm] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', definition: '', discipline: null, course: null, specialty: null });
  const [showOnlySelected, setShowOnlySelected] = useState(false);
  const [hideSecondaryLinks, setHideSecondaryLinks] = useState(false);
  const [hierarchicalLayout, setHierarchicalLayout] = useState(true);

  // Типы связей, которые считаются второстепенными
  const SECONDARY_LINK_TYPES = ["example", "uses"];

  const fetchTermConnections = async (termId) => {
    try {
      // Проверяем оба возможных ключа токена
      const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
      if (!token) {
        message.error('Требуется авторизация');
        return;
      }

      const response = await fetch(`${API_BASE}/terms/${termId}/connections/`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (response.status === 401) {
        // Если токен истек, пробуем обновить его
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          try {
            const refreshResponse = await fetch(`${API_BASE}/token/refresh/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ refresh: refreshToken })
            });

            if (refreshResponse.ok) {
              const { access } = await refreshResponse.json();
              // Сохраняем токен под обоими ключами для совместимости
              localStorage.setItem('token', access);
              localStorage.setItem('accessToken', access);
              
              // Повторяем запрос с новым токеном
              const retryResponse = await fetch(`${API_BASE}/terms/${termId}/connections/`, {
                method: 'GET',
                headers: {
                  'Authorization': `Bearer ${access}`,
                  'Content-Type': 'application/json',
                  'Accept': 'application/json'
                }
              });

              if (!retryResponse.ok) {
                throw new Error(`Ошибка загрузки связей: ${retryResponse.status}`);
              }

              const connections = await retryResponse.json();
              return processConnectionsData(connections);
            }
          } catch (refreshError) {
            console.error('Ошибка обновления токена:', refreshError);
            message.error('Требуется повторная авторизация');
            return;
          }
        } else {
          message.error('Требуется повторная авторизация');
          return;
        }
      }

      if (!response.ok) {
        throw new Error(`Ошибка загрузки связей: ${response.status}`);
      }

      const connections = await response.json();
      return processConnectionsData(connections);
    } catch (err) {
      console.error("Ошибка при загрузке связей термина:", err);
      message.error(err.message);
      return null;
    }
  };

  // Выносим обработку данных в отдельную функцию
  const processConnectionsData = (connections) => {
    if (!connections || !connections.term || !connections.connected_terms || !connections.links) {
      throw new Error('Неверный формат данных от сервера');
    }
      
    // Считаем, сколько раз встречается каждый label среди всех узлов (term + connected_terms)
    const allTerms = [connections.term, ...connections.connected_terms];
    const labelCounts = {};
    allTerms.forEach(t => {
      labelCounts[t.name] = (labelCounts[t.name] || 0) + 1;
    });
    // Для назначения цвета каждому id с одинаковым label
    const labelColorIndexes = {};

    // Создаем узлы
    const nodes = new DataSet([
      {
        id: connections.term.id,
        label: connections.term.name,
        title: connections.term.definition || connections.term.name,
        group: "selected",
        font: {
          size: 20,
          face: "Arial",
          color: "#2c3e50",
          strokeWidth: 2,
          strokeColor: "#fff"
        },
        shape: "dot",
        size: 30,
        borderWidth: 3,
        shadow: false,
        color: {
          background: "#fff",
          border: (() => {
            // Если термин не дублируется — синий, иначе по палитре
            if (labelCounts[connections.term.name] === 1) return '#1890ff';
            if (!labelColorIndexes[connections.term.name]) labelColorIndexes[connections.term.name] = 0;
            const idx = labelColorIndexes[connections.term.name]++;
            return DUPLICATE_TERM_COLORS[idx % DUPLICATE_TERM_COLORS.length];
          })(),
          highlight: {
            background: "#e3f2fd",
            border: "#e74c3c"
          },
          hover: {
            background: "#e3f2fd",
            border: "#e74c3c"
          }
        }
      },
      ...connections.connected_terms.map(term => {
        // Назначаем цвет для каждого id с одинаковым label
        if (!labelColorIndexes[term.name]) labelColorIndexes[term.name] = 0;
        const idx = labelColorIndexes[term.name]++;
        return {
          id: term.id,
          label: term.name,
          title: term.definition || term.name,
          group: "connected",
          font: {
            size: 16,
            face: "Arial",
            color: "#2c3e50",
            strokeWidth: 2,
            strokeColor: "#fff"
          },
          shape: "dot",
          size: 20,
          borderWidth: 2,
          shadow: false,
          color: {
            background: "#fff",
            border: labelCounts[term.name] === 1 ? '#1890ff' : DUPLICATE_TERM_COLORS[idx % DUPLICATE_TERM_COLORS.length],
            highlight: {
              background: "#e3f2fd",
              border: "#2196f3"
            },
            hover: {
              background: "#e3f2fd",
              border: "#2196f3"
            }
          }
        };
      })
    ]);

    // Создаем связи
    const nodeDegree = {};
    connections.links.forEach(link => {
      nodeDegree[link.source.id] = (nodeDegree[link.source.id] || 0) + 1;
      nodeDegree[link.target.id] = (nodeDegree[link.target.id] || 0) + 1;
    });

    const edges = new DataSet(
      connections.links.map(link => {
        const color = LINK_TYPE_COLORS[link.link_type] || LINK_TYPE_COLORS.default;
        const degree = Math.max(nodeDegree[link.source.id] || 1, nodeDegree[link.target.id] || 1);
        return {
          from: link.source.id,
          to: link.target.id,
          arrows: {
            to: { enabled: true, scaleFactor: 0.8, type: "arrow" }
          },
          smooth: { type: "curvedCW", roundness: 0.3 },
          color: { color, highlight: color, hover: color, opacity: 0.8 },
          font: {
            size: 14,
            face: "Arial",
            color: "#2c3e50",
            align: "middle",
            strokeWidth: 2,
            strokeColor: "#ffffff",
            background: "#ffffff"
          },
          width: Math.min(2 + degree, 10),
          selectionWidth: 3,
          hoverWidth: 3,
          shadow: { enabled: true, color: "rgba(0,0,0,0.08)", size: 3, x: 1, y: 1 },
        title: LINK_TYPE_LABELS[link.link_type] || link.link_type
        };
      })
    );

    return { nodes, edges };
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [termsResponse, linksResponse] = await Promise.all([
          fetch(`${API_BASE}/terms/`),
          fetch(`${API_BASE}/links/`)
        ]);

        if (!termsResponse.ok || !linksResponse.ok) {
          throw new Error("Ошибка загрузки данных");
        }

        const terms = await termsResponse.json();
        setTerms(terms);
        const links = await linksResponse.json();
        setLinks(links);

        // --- Новый блок: считаем количество терминов с одинаковым именем ---
        const labelCounts = {};
        terms.forEach(t => {
          labelCounts[t.name] = (labelCounts[t.name] || 0) + 1;
        });
        const labelColorIndexes = {};
        // --- Конец блока ---

        // Создаем узлы из терминов
        const nodePositions = {};
        const getValidPosition = (existingPositions) => {
          const minDistance = 100; // Минимальное расстояние между узлами
          let x, y;
          let attempts = 0;
          const maxAttempts = 50;

          do {
            x = Math.random() * 600 - 300; // Диапазон от -300 до 300
            y = Math.random() * 600 - 300;
            attempts++;

            // Проверяем расстояние до всех существующих позиций
            const tooClose = Object.values(existingPositions).some(pos => {
              const dx = pos.x - x;
              const dy = pos.y - y;
              return Math.sqrt(dx * dx + dy * dy) < minDistance;
            });

            if (!tooClose || attempts >= maxAttempts) break;
          } while (true);

          return { x, y };
        };

        const nodes = new DataSet(
          terms.map(term => {
            const position = getValidPosition(nodePositions);
            nodePositions[term.id] = position;
            // --- Новый блок: выбираем цвет для дублирующихся терминов ---
            if (!labelColorIndexes[term.name]) labelColorIndexes[term.name] = 0;
            const idx = labelColorIndexes[term.name]++;
            const borderColor = labelCounts[term.name] === 1 ? '#1890ff' : DUPLICATE_TERM_COLORS[idx % DUPLICATE_TERM_COLORS.length];
            // --- Конец блока ---
            return {
              id: term.id,
              label: term.name,
              title: term.definition || term.name,
              group: "terms",
              font: {
                size: 16,
                face: "Arial",
                color: "#2c3e50",
                strokeWidth: 2,
                strokeColor: "#ffffff"
              },
              shape: "dot",
              size: 20,
              borderWidth: 2,
              shadow: false,
              x: position.x,
              y: position.y,
              color: {
                background: "#fff",
                border: borderColor,
                highlight: {
                  background: "#e3f2fd",
                  border: borderColor
                },
                hover: {
                  background: "#e3f2fd",
                  border: borderColor
                }
              }
            };
          })
        );

        // Создаем связи между терминами
        const edges = new DataSet(
          links.map(link => {
            const color = LINK_TYPE_COLORS[link.link_type] || LINK_TYPE_COLORS.default;
            return {
              from: link.source.id,
              to: link.target.id,
              arrows: {
                to: { 
                  enabled: true, 
                  scaleFactor: 0.8,
                  type: "arrow"
                }
              },
              smooth: {
                type: "curvedCW",
                roundness: 0.3
              },
              color: {
                color,
                highlight: color,
                hover: color,
                opacity: 0.8
              },
              font: {
                size: 14,
                face: "Arial",
                color: "#2c3e50",
                align: "middle",
                strokeWidth: 2,
                strokeColor: "#ffffff",
                background: "#ffffff"
              },
              width: 2,
              selectionWidth: 3,
              hoverWidth: 3,
              shadow: {
                enabled: true,
                color: "rgba(0,0,0,0.08)",
                size: 3,
                x: 1,
                y: 1
              },
              title: LINK_TYPE_LABELS[link.link_type] || link.link_type
            };
          })
        );

        const graphData = { nodes, edges };
        setData(graphData);

      } catch (err) {
        console.error("Ошибка при загрузке данных:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (!data || !graphRef.current) return;

    const options = {
      nodes: {
        shape: "dot",
        size: 25,
        borderWidth: 2,
        borderWidthSelected: 5,
        borderWidthHover: 4,
        shadow: false,
        font: {
          size: 16,
          face: "Arial",
          color: "#2c3e50",
          strokeWidth: 2,
          strokeColor: "#fff"
        },
        color: {
          background: "#fff",
          border: "#bbb", // серый по умолчанию
          highlight: {
            background: "#e3f2fd",
            border: "#007bff" // яркая обводка при выборе
          },
          hover: {
            background: "#e3f2fd",
            border: "#007bff"
          }
        }
      },
      edges: {
        arrows: {
          to: { enabled: true, scaleFactor: 0.8, type: "arrow" }
        },
        smooth: { type: "continuous", forceDirection: "none", roundness: 0.4 },
        color: { inherit: false, opacity: 0.7 },
        font: {
          size: 14,
          face: "Arial",
          color: "#2c3e50",
          align: "middle",
          strokeWidth: 2,
          strokeColor: "#fff",
          background: "#fff"
        },
        width: 2,
        selectionWidth: 3,
        hoverWidth: 3,
        shadow: { enabled: true, color: "rgba(0,0,0,0.08)", size: 3, x: 1, y: 1 }
      },
      layout: hierarchicalLayout ? {
        hierarchical: {
          enabled: true,
          direction: "UD",
          sortMethod: "directed",
          levelSeparation: 250,
          nodeSpacing: 200
        }
      } : { improvedLayout: true, randomSeed: 42 },
      physics: hierarchicalLayout ? { enabled: false } : {
        enabled: true,
        solver: "forceAtlas2Based",
        forceAtlas2Based: {
          gravitationalConstant: -80,
          centralGravity: 0.02,
          springLength: 180,
          springConstant: 0.09,
          damping: 0.5,
          avoidOverlap: 1.2
        },
        stabilization: { enabled: true, iterations: 1200, updateInterval: 25, fit: true }
      },
      interaction: {
        hover: true,
        tooltipDelay: 120,
        zoomView: true,
        dragView: true,
        navigationButtons: true,
        keyboard: { enabled: true, speed: { x: 10, y: 10, zoom: 0.1 }, bindToWindow: true },
        dragNodes: true,
        dragView: true,
        hideEdgesOnDrag: false,
        hideNodesOnDrag: false
      },
    };

    try {
      if (networkRef.current) {
        networkRef.current.destroy();
      }

      // Фильтрация узлов и связей
      const filteredNodes = data && terms.length > 0 ? data.nodes.get().filter(node => {
        const term = terms.find(t => t.id === node.id);
        if (!term) return false;
        let disciplineOk = true;
        let courseOk = true;
        let specialtyOk = true;
        if (selectedDiscipline) {
          disciplineOk = term.discipline && term.discipline.id === selectedDiscipline;
        }
        if (selectedCourse) {
          courseOk = term.course && term.course.id === selectedCourse;
        }
        if (selectedSpecialty) {
          specialtyOk = term.specialty && term.specialty.id === selectedSpecialty;
        }
        return disciplineOk && courseOk && specialtyOk;
      }) : (data ? data.nodes.get() : []);
      const filteredNodeIds = new Set(filteredNodes.map(n => n.id));
      const filteredEdges = data ? data.edges.get().filter(edge =>
        filteredNodeIds.has(edge.from) && filteredNodeIds.has(edge.to)
      ) : [];

      networkRef.current = new Network(graphRef.current, { nodes: filteredNodes, edges: filteredEdges }, options);

      // Обработчик клика по узлу
      networkRef.current.on("click", async function(params) {
        if (params.nodes.length > 0) {
          const nodeId = params.nodes[0];
          const term = data.nodes.get(nodeId);
          if (term) {
            try {
              if (editMode && userRole === 'teacher') {
                return;
              }
              setSelectedTerm(term);
              setDrawerVisible(true);
              // Загружаем подробные данные о термине
              const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
              const response = await fetch(`${API_BASE}/terms/${nodeId}/`, {
                headers: {
                  'Authorization': token ? `Bearer ${token}` : undefined,
                  'Content-Type': 'application/json',
                  'Accept': 'application/json'
                }
              });
              if (response.ok) {
                const details = await response.json();
                setSelectedTermDetails(details);
              } else {
                setSelectedTermDetails(null);
              }
            } catch (err) {
              setSelectedTermDetails(null);
              console.error("Ошибка при загрузке связей:", err);
              message.error("Не удалось загрузить связи термина");
            }
          }
        }
      });

      // Обработчик двойного клика по узлу
      networkRef.current.on("doubleClick", function(params) {
        if (params.nodes.length > 0) {
          const nodeId = params.nodes[0];
          networkRef.current.focus(nodeId, {
            scale: 1.5,
            animation: true
          });
        }
      });

      // В режиме редактирования: обработка кликов по узлам
      if (editMode && userRole === 'teacher') {
        networkRef.current.on('click', function(params) {
          if (params.nodes.length > 0) {
            const nodeId = params.nodes[0];
            if (!selectedSource) {
              setSelectedSource(nodeId);
              message.info('Выберите второй термин');
            } else if (!selectedTarget && nodeId !== selectedSource) {
              setSelectedTarget(nodeId);
              // Проверяем, есть ли связь с выбранным типом и направлением
              const hasExactConnection = data.edges.get().some(edge =>
                edge.from === selectedSource && edge.to === nodeId && edge.title === (LINK_TYPE_LABELS[linkType] || linkType)
              );
              if (hasExactConnection) {
                // Если связь с таким направлением и типом есть - предлагаем удалить
                const edge = data.edges.get().find(edge => 
                  edge.from === selectedSource && edge.to === nodeId && edge.title === (LINK_TYPE_LABELS[linkType] || linkType)
                );
                // Находим соответствующую связь в данных API
                const apiLink = links.find(link => 
                  link.source.id === selectedSource && link.target.id === nodeId && (LINK_TYPE_LABELS[link.link_type] || link.link_type) === (LINK_TYPE_LABELS[linkType] || linkType)
                );
                if (apiLink) {
                  setSelectedEdge({ ...edge, apiId: apiLink.id });
                  setShowDeleteModal(true);
                } else {
                  message.error('Не удалось найти ID связи');
                }
              } else {
                // Если такой связи нет - предлагаем создать
                setShowLinkModal(true);
              }
            }
          }
        });
      }

      // Получаем termId из URL параметров и фокусируемся на соответствующем узле
      const params = new URLSearchParams(location.search);
      const termIdParam = params.get('termId');
      if (termIdParam && networkRef.current) {
        const nodeIdToFocus = Number(termIdParam);
        // Убедимся, что узел существует в текущих данных графа
        if (filteredNodeIds.has(nodeIdToFocus)) {
          networkRef.current.focus(nodeIdToFocus, {
            scale: 1.5, // Масштаб
            animation: true // Анимация фокусировки
          });
          // Опционально: выделить сфокусированный узел
           networkRef.current.selectNodes([nodeIdToFocus]);
        }
         // Очищаем параметр из URL после использования, чтобы избежать фокусировки при последующих обновлениях
        // history.replace(location.pathname);
      }

      // Подсветка соседей и связей при наведении на узел
      networkRef.current.on("hoverNode", function(params) {
        const nodeId = params.node;
        const connectedNodeIds = networkRef.current.getConnectedNodes(nodeId);
        const connectedEdgeIds = networkRef.current.getConnectedEdges(nodeId);
        networkRef.current.selectNodes([nodeId, ...connectedNodeIds]);
        networkRef.current.selectEdges(connectedEdgeIds);
      });
      networkRef.current.on("blurNode", function(params) {
        networkRef.current.unselectAll();
      });

    } catch (err) {
      console.error("Ошибка при инициализации графа:", err);
      setError(err.message);
    }
  }, [data, terms, selectedDiscipline, selectedCourse, selectedSpecialty, editMode, userRole, selectedSource, selectedTarget, links, location.search]);

  useEffect(() => {
    if (networkRef.current && data && data.nodes && Object.keys(nodePositions).length === 0) {
      const positions = networkRef.current.getPositions();
      setNodePositions(positions);
    }
  }, [data]);

  // useEffect для отслеживания выхода из режима редактирования
  useEffect(() => {
    if (!editMode && networkRef.current && data && data.nodes) {
      // Снимаем фиксацию со всех узлов
      const unfixedNodes = data.nodes.get().map(node => ({ ...node, fixed: false }));
      data.nodes.update(unfixedNodes);
      networkRef.current.setOptions({ physics: true });
    }
  }, [editMode]);

  const handleSaveTerm = async () => {
    if (!selectedTerm) return;

    try {
      const response = await fetch(`${API_BASE}/saved-terms/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ term_id: selectedTerm.id })
      });

      if (response.ok) {
        message.success('Термин успешно сохранен');
        setSavedTerms([...savedTerms, selectedTerm.id]);
      } else {
        const data = await response.json();
        if (response.status === 400 && (data.detail?.includes('уже сохранен') || (typeof data === 'object' && Object.values(data).join(' ').includes('уже сохранен')))) {
          message.info('Термин уже сохранён');
          return;
        }
        message.error(data.detail || 'Ошибка при сохранении термина');
      }
    } catch (err) {
      console.error('Ошибка при сохранении термина:', err);
      message.error('Ошибка при сохранении термина');
    }
  };

  // Получаем дисциплины, курсы и специальности при загрузке
  useEffect(() => {
    fetch(`${API_BASE}/disciplines/`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setDisciplines);
    fetch(`${API_BASE}/courses/`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setCourses);
    fetch(`${API_BASE}/specialties/`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } })
      .then(res => res.json()).then(setSpecialties);
  }, []);

  // Добавляем функцию возврата к общему графу
  const handleBackToMainGraph = () => {
    if (originalData && networkRef.current) {
      // Просто возвращаем оригинальные узлы и связи без изменения цвета
      const updatedNodes = originalData.nodes.get().map(node => ({
        ...node,
        fixed: false, // снимаем фиксацию
        shadow: false
      }));
      const updatedData = {
        nodes: new DataSet(updatedNodes),
        edges: originalData.edges
      };
      networkRef.current.setData(updatedData);
      networkRef.current.setOptions({ physics: true }); // включаем физику
      setData(updatedData);
      setIsViewingConnections(false);
      setSelectedTerm(null);
      setDrawerVisible(false);
    }
  };

  const exportGraphAsImage = () => {
    if (!networkRef.current) {
      message.error('Граф не инициализирован');
      return;
    }
    try {
      const scale = 3; // увеличим масштаб для высокого разрешения
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = graphRef.current.offsetWidth * scale;
      tempCanvas.height = graphRef.current.offsetHeight * scale;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.scale(scale, scale);
      tempCtx.fillStyle = 'white';
      tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
      const graphCanvas = networkRef.current.canvas.frame.canvas;
      tempCtx.drawImage(graphCanvas, 0, 0);
      const link = document.createElement('a');
      link.download = 'semantic-graph.png';
      link.href = tempCanvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      message.success('Граф успешно экспортирован');
    } catch (error) {
      console.error('Ошибка при экспорте графа:', error);
      message.error('Не удалось экспортировать граф');
    }
  };

  const renderNodeContextMenu = ({ event, node }) => {
    event.preventDefault();
    setContextMenuPosition({ x: event.clientX, y: event.clientY });
    setSelectedNode(node);
  };

  const renderEdgeContextMenu = ({ event, edge }) => {
    event.preventDefault();
    setContextMenuPosition({ x: event.clientX, y: event.clientY });
    setSelectedEdge(edge);
  };

  // Функции для получения названий из ID
  const getDisciplineName = (disciplineId) => {
    // Проверяем, что disciplines является массивом, прежде чем вызывать find
    const discipline = Array.isArray(disciplines) ? disciplines.find(d => d.id === disciplineId) : null;
    return discipline ? discipline.name : 'Неизвестная дисциплина';
  };

  const getCourseName = (courseId) => {
    // ... existing code ...
  };

  // Добавляю функцию handleDeleteTerm
  function handleDeleteTerm(termId) {
    Modal.confirm({
      title: 'Удалить термин',
      content: 'Вы уверены, что хотите удалить этот термин? Это действие необратимо.',
      okText: 'Удалить',
      okType: 'danger',
      cancelText: 'Отмена',
      onOk: async () => {
        try {
          const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
          const response = await fetch(`${API_BASE}/terms/${termId}/`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            }
          });
          if (!response.ok) throw new Error('Ошибка при удалении термина');
          message.success('Термин успешно удалён');
          setDrawerVisible(false);
          setSelectedTermDetails(null);
          await refreshGraphData(); // обновить граф после удаления
        } catch (e) {
          message.error(e.message || 'Ошибка при удалении термина');
        }
      }
    });
  }

  // Функция для старта редактирования
  function startEditTerm() {
    setEditForm({
      name: selectedTermDetails.name || '',
      definition: selectedTermDetails.definition || '',
      discipline: selectedTermDetails.discipline?.id || null,
      course: selectedTermDetails.course?.id || null,
      specialty: selectedTermDetails.specialty?.id || null,
    });
    setIsEditingTerm(true);
  }

  // Функция для обновления графа (fetch terms + links)
  async function refreshGraphData() {
    try {
      const [termsResponse, linksResponse] = await Promise.all([
        fetch(`${API_BASE}/terms/`),
        fetch(`${API_BASE}/links/`)
      ]);
      if (!termsResponse.ok) throw new Error(`Ошибка загрузки терминов: ${termsResponse.status}`);
      if (!linksResponse.ok) throw new Error(`Ошибка загрузки связей: ${linksResponse.status}`);
      const terms = await termsResponse.json();
      const links = await linksResponse.json();
      if (!Array.isArray(terms) || !Array.isArray(links)) throw new Error('Неверный формат данных от сервера');
      setTerms(terms);
      setLinks(links);
      // Пересобираем граф
      // --- Новый блок: считаем количество терминов с одинаковым именем ---
      const labelCounts = {};
      terms.forEach(t => {
        labelCounts[t.name] = (labelCounts[t.name] || 0) + 1;
      });
      const labelColorIndexes = {};
      // --- Конец блока ---
      // Создаем узлы из терминов
      const nodePositions = {};
      const getValidPosition = (existingPositions) => {
        const minDistance = 100;
        let x, y;
        let attempts = 0;
        const maxAttempts = 50;
        do {
          x = Math.random() * 600 - 300;
          y = Math.random() * 600 - 300;
          attempts++;
          const tooClose = Object.values(existingPositions).some(pos => {
            const dx = pos.x - x;
            const dy = pos.y - y;
            return Math.sqrt(dx * dx + dy * dy) < minDistance;
          });
          if (!tooClose || attempts >= maxAttempts) break;
        } while (true);
        return { x, y };
      };
      const nodes = new DataSet(
        terms.map(term => {
          const position = getValidPosition(nodePositions);
          nodePositions[term.id] = position;
          if (!labelColorIndexes[term.name]) labelColorIndexes[term.name] = 0;
          const idx = labelColorIndexes[term.name]++;
          const borderColor = labelCounts[term.name] === 1 ? '#1890ff' : DUPLICATE_TERM_COLORS[idx % DUPLICATE_TERM_COLORS.length];
          return {
            id: term.id,
            label: term.name,
            title: term.definition || term.name,
            group: "terms",
            font: {
              size: 16,
              face: "Arial",
              color: "#2c3e50",
              strokeWidth: 2,
              strokeColor: "#ffffff"
            },
            shape: "dot",
            size: 20,
            borderWidth: 2,
            shadow: false,
            x: position.x,
            y: position.y,
            color: {
              background: "#fff",
              border: borderColor,
              highlight: {
                background: "#e3f2fd",
                border: borderColor
              },
              hover: {
                background: "#e3f2fd",
                border: borderColor
              }
            }
          };
        })
      );
      const edges = new DataSet(
        links.map(link => {
          const color = LINK_TYPE_COLORS[link.link_type] || LINK_TYPE_COLORS.default;
          return {
            from: link.source.id,
            to: link.target.id,
            arrows: {
              to: { 
                enabled: true, 
                scaleFactor: 0.8,
                type: "arrow"
              }
            },
            smooth: {
              type: "curvedCW",
              roundness: 0.3
            },
            color: {
              color,
              highlight: color,
              hover: color,
              opacity: 0.8
            },
            font: {
              size: 14,
              face: "Arial",
              color: "#2c3e50",
              align: "middle",
              strokeWidth: 2,
              strokeColor: "#ffffff",
              background: "#ffffff"
            },
            width: 2,
            selectionWidth: 3,
            hoverWidth: 3,
            shadow: {
              enabled: true,
              color: "rgba(0,0,0,0.08)",
              size: 3,
              x: 1,
              y: 1
            },
            title: LINK_TYPE_LABELS[link.link_type] || link.link_type
          };
        })
      );
      setData({ nodes, edges });
    } catch (err) {
      message.error('Ошибка при обновлении графа: ' + err.message);
    }
  }

  // Функция для сохранения изменений
  async function saveEditTerm() {
    // Валидация: хотя бы одно из полей должно быть заполнено
    if (!editForm.discipline && !editForm.course && !editForm.specialty) {
      message.error('Термин должен быть связан хотя бы с одним из: курс, дисциплина или специальность');
      return;
    }
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('accessToken');
      const response = await fetch(`${API_BASE}/terms/${selectedTermDetails.id}/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          name: editForm.name,
          definition: editForm.definition,
          discipline_id: editForm.discipline || null,
          course_id: editForm.course || null,
          specialty_id: editForm.specialty || null,
        })
      });
      if (!response.ok) {
        let errorMsg = 'Ошибка при сохранении';
        try {
          const err = await response.json();
          if (err && typeof err === 'object') {
            errorMsg = Object.values(err).flat().join('; ');
          }
        } catch {}
        throw new Error(errorMsg);
      }
      const updated = await response.json();
      setSelectedTermDetails(updated);
      setIsEditingTerm(false);
      message.success('Термин обновлён');
      await refreshGraphData(); // обновить граф после сохранения
    } catch (e) {
      message.error(e.message || 'Ошибка при сохранении');
    }
  }

  if (error) {
    return (
      <Card>
        <Typography.Text type="danger">{error}</Typography.Text>
      </Card>
    );
  }

  return (
    <div style={{ height: '85vh', display: 'flex', flexDirection: 'column', background: '#fff' }}>
      {/* Outer container for controls and legend */}
      <div style={{ marginBottom: 16 }}> {/* Adjusted styles for layout */}
        {/* New intermediate container for centering filters and buttons */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
          {/* Inner div with filters and main buttons - apply top margin here */}
          <div className="mt-6" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: '24px' }}>
            {isViewingConnections && (
              <Button 
                onClick={handleBackToMainGraph}
                icon={<ArrowLeftOutlined />}
                style={{ marginRight: 8 }}
              >
                Назад к общему графу
              </Button>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Select
                placeholder="Дисциплина"
                value={selectedDiscipline}
                onChange={v => setSelectedDiscipline(v)}
                allowClear
                style={{ width: 200 }}
              >
                {Array.isArray(disciplines) && disciplines.map(d => <Option key={d.id} value={d.id}>{d.name}</Option>)}
              </Select>
              {/* Иконка для открытия описания дисциплины */}
              <InfoCircleOutlined
                style={{
                  color: selectedDiscipline ? '#1890ff' : '#ccc',
                  fontSize: 20,
                  cursor: selectedDiscipline ? 'pointer' : 'not-allowed',
                  transition: 'color 0.2s',
                  marginLeft: 2
                }}
                onClick={() => selectedDiscipline && setDisciplineModalVisible(true)}
                title={selectedDiscipline ? 'Показать описание дисциплины' : 'Сначала выберите дисциплину'}
              />
            </div>
            <Select
              placeholder="Курс"
              value={selectedCourse}
              onChange={v => setSelectedCourse(v)}
              allowClear
              style={{ width: 200 }}
            >
              {Array.isArray(courses) && courses.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
            </Select>
            <Select
              placeholder="Специальность"
              value={selectedSpecialty}
              onChange={v => setSelectedSpecialty(v)}
              allowClear
              style={{ width: 200 }}
            >
              {Array.isArray(specialties) && specialties.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
            </Select>
            <Button onClick={() => { setSelectedDiscipline(null); setSelectedCourse(null); setSelectedSpecialty(null); }}>
              Сбросить все фильтры
            </Button>
            {userRole === 'teacher' && (
              <Button type={editMode ? 'primary' : 'default'} onClick={() => setEditMode(e => !e)}>
                {editMode ? 'Выйти из режима редактирования' : 'Режим редактирования связей'}
              </Button>
            )}
            <Button icon={<SaveOutlined />} onClick={exportGraphAsImage}>
              Экспортировать граф как PNG
            </Button>
          </div>
        </div>
        {/* Legend below the filters/buttons block */}
        {/* Wrap legend in a new div for centering */}
        <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
          <Space size={4} style={{ marginLeft: 16, flexWrap: 'wrap', marginTop: '16px' }}> {/* Keep margin-top for spacing from filters, remove marginLeft */}
            <Tag color={LINK_TYPE_COLORS.synonym} style={{ color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Синоним</Tag>
            <Tag color={LINK_TYPE_COLORS.antonym} style={{ color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Антоним</Tag>
            <Tag color={LINK_TYPE_COLORS.related} style={{ borderColor: LINK_TYPE_COLORS.related, color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Связан</Tag>
            <Tag color={LINK_TYPE_COLORS.part_of} style={{ borderColor: LINK_TYPE_COLORS.part_of, color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Часть</Tag>
            <Tag color={LINK_TYPE_COLORS.example} style={{ borderColor: LINK_TYPE_COLORS.example, color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Пример</Tag>
            <Tag color={LINK_TYPE_COLORS.uses} style={{ borderColor: LINK_TYPE_COLORS.uses, color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Использует</Tag>
            <Tag color={LINK_TYPE_COLORS.cause} style={{ borderColor: LINK_TYPE_COLORS.cause, color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Причина</Tag>
            <Tag color={LINK_TYPE_COLORS.effect} style={{ borderColor: LINK_TYPE_COLORS.effect, color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>Следствие</Tag>
          </Space>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <div ref={graphRef} style={{ height: '100%', width: '100%', background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} />
      </div>
      
      <Drawer
        title="Информация о термине"
        placement="right"
        onClose={() => { setDrawerVisible(false); setSelectedTermDetails(null); setIsEditingTerm(false); }}
        visible={drawerVisible}
        width={400}
      >
        {selectedTermDetails ? (
          <div>
            {userRole === 'teacher' && isEditingTerm ? (
              <>
                <Form layout="vertical">
                  <Form.Item label="Название">
                    <input
                      value={editForm.name}
                      onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                      style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                    />
                  </Form.Item>
                  <Form.Item label="Определение">
                    <textarea
                      value={editForm.definition}
                      onChange={e => setEditForm(f => ({ ...f, definition: e.target.value }))}
                      style={{ width: '100%', minHeight: 60, padding: 8, borderRadius: 4, border: '1px solid #ccc' }}
                    />
                  </Form.Item>
                  <Form.Item label="Дисциплина">
                    <Select
                      value={editForm.discipline}
                      onChange={v => setEditForm(f => ({ ...f, discipline: v }))}
                      style={{ width: '100%' }}
                      allowClear
                    >
                      {Array.isArray(disciplines) && disciplines.map(d => <Option key={d.id} value={d.id}>{d.name}</Option>)}
                    </Select>
                  </Form.Item>
                  <Form.Item label="Курс">
                    <Select
                      value={editForm.course}
                      onChange={v => setEditForm(f => ({ ...f, course: v }))}
                      style={{ width: '100%' }}
                      allowClear
                    >
                      {Array.isArray(courses) && courses.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
                    </Select>
                  </Form.Item>
                  <Form.Item label="Специальность">
                    <Select
                      value={editForm.specialty}
                      onChange={v => setEditForm(f => ({ ...f, specialty: v }))}
                      style={{ width: '100%' }}
                      allowClear
                    >
                      {Array.isArray(specialties) && specialties.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                    </Select>
                  </Form.Item>
                </Form>
                <Space>
                  <Button type="primary" onClick={saveEditTerm}>Сохранить</Button>
                  <Button onClick={() => setIsEditingTerm(false)}>Отмена</Button>
                </Space>
              </>
            ) : (
              <>
            <Title level={4}>{selectedTermDetails.name}</Title>
            <Paragraph>{selectedTermDetails.definition}</Paragraph>
            {/* Связанные дисциплины */}
            {selectedTermDetails.disciplines && Array.isArray(selectedTermDetails.disciplines) && selectedTermDetails.disciplines.length > 0 && (
              <Paragraph><b>Связанные дисциплины:</b> {selectedTermDetails.disciplines.map(d => d.name).join(', ')}</Paragraph>
            )}
            {/* Одна дисциплина */}
            {selectedTermDetails.discipline && selectedTermDetails.discipline.name && (
              <Paragraph><b>Дисциплина:</b> {selectedTermDetails.discipline.name}</Paragraph>
            )}
                {/* Курс */}
                {selectedTermDetails.course && selectedTermDetails.course.name && (
                  <Paragraph><b>Курс:</b> {selectedTermDetails.course.name}</Paragraph>
                )}
                {/* Специальность */}
                {selectedTermDetails.specialty && selectedTermDetails.specialty.name && (
                  <Paragraph><b>Специальность:</b> {selectedTermDetails.specialty.name}</Paragraph>
            )}
            {/* Преподаватель */}
            {selectedTermDetails.created_by && (
              <Paragraph><b>Преподаватель:</b> {[
                selectedTermDetails.created_by.profile?.first_name,
                selectedTermDetails.created_by.profile?.patronymic,
                selectedTermDetails.created_by.profile?.last_name
              ].filter(Boolean).join(' ') || selectedTermDetails.created_by.username || selectedTermDetails.created_by.email}
              </Paragraph>
            )}
            {/* Дата добавления */}
            {selectedTermDetails.created_at && (
              <Paragraph><b>Дата добавления:</b> {new Date(selectedTermDetails.created_at).toLocaleDateString()}</Paragraph>
            )}
            <Space>
                  {userRole === 'teacher' ? (
                    <>
                      <Button
                        type="primary"
                        icon={<EditOutlined />}
                        onClick={startEditTerm}
                      >
                        Редактировать
                      </Button>
                      <Button
                        danger
                        icon={<CloseOutlined />}
                        onClick={() => handleDeleteTerm(selectedTermDetails.id)}
                      >
                        Удалить
                      </Button>
                    </>
                  ) : (
                    <>
              <Button
                type="primary"
                icon={<SaveOutlined />}
                onClick={handleSaveTerm}
                disabled={savedTerms.includes(selectedTermDetails.id)}
              >
                {savedTerms.includes(selectedTermDetails.id) ? 'Сохранено' : 'Сохранить'}
              </Button>
              {userRole !== 'student' && (
              <Button
                icon={<InfoCircleOutlined />}
                onClick={() => window.open(`/terms/${selectedTermDetails.id}`, '_blank')}
              >
                Подробнее
              </Button>
              )}
                    </>
                  )}
            </Space>
              </>
            )}
          </div>
        ) : (
          <Spin size="large" style={{ margin: '40px auto', display: 'block' }} />
        )}
      </Drawer>

      {/* Модальное окно для удаления связи */}
      <Modal
        open={showDeleteModal}
        onCancel={() => { 
          setShowDeleteModal(false); 
          setSelectedEdge(null);
          setSelectedSource(null);
          setSelectedTarget(null);
        }}
        onOk={async () => {
          if (!selectedEdge || !selectedEdge.apiId) return;
          try {
            const res = await fetch(`${API_BASE}/links/${selectedEdge.apiId}/`, {
              method: 'DELETE',
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
              }
            });
            if (!res.ok) throw new Error('Ошибка при удалении связи');
            setShowDeleteModal(false);
            setSelectedEdge(null);
            setSelectedSource(null);
            setSelectedTarget(null);
            message.success('Связь успешно удалена');
            
            // Обновляем данные графа
            try {
              const [termsResponse, linksResponse] = await Promise.all([
                fetch(`${API_BASE}/terms/`),
                fetch(`${API_BASE}/links/`)
              ]);

              if (!termsResponse.ok) {
                throw new Error(`Ошибка загрузки терминов: ${termsResponse.status}`);
              }
              if (!linksResponse.ok) {
                throw new Error(`Ошибка загрузки связей: ${linksResponse.status}`);
              }

              const terms = await termsResponse.json();
              const links = await linksResponse.json();

              if (!Array.isArray(terms) || !Array.isArray(links)) {
                throw new Error('Неверный формат данных от сервера');
              }

              setTerms(terms);
              setLinks(links);

              // Обновляем только связи в существующем графе
              const currentNodes = data.nodes.get();
              const newEdges = new DataSet(
                links.map(link => {
                  const color = LINK_TYPE_COLORS[link.link_type] || LINK_TYPE_COLORS.default;
                  return {
                    from: link.source.id,
                    to: link.target.id,
                    arrows: {
                      to: { 
                        enabled: true, 
                        scaleFactor: 0.8,
                        type: "arrow"
                      }
                    },
                    smooth: {
                      type: "curvedCW",
                      roundness: 0.3
                    },
                    color: {
                      color,
                      highlight: color,
                      hover: color,
                      opacity: 0.8
                    },
                    font: {
                      size: 14,
                      face: "Arial",
                      color: "#2c3e50",
                      align: "middle",
                      strokeWidth: 2,
                      strokeColor: "#ffffff",
                      background: "#ffffff"
                    },
                    width: 2,
                    selectionWidth: 3,
                    hoverWidth: 3,
                    shadow: {
                      enabled: true,
                      color: "rgba(0,0,0,0.1)",
                      size: 3,
                      x: 1,
                      y: 1
                    },
                    title: LINK_TYPE_LABELS[link.link_type] || link.link_type
                  };
                })
              );

              // Обновляем только связи, сохраняя текущие позиции узлов
              const graphData = { 
                nodes: new DataSet(currentNodes),
                edges: newEdges 
              };
              setData(graphData);

              // Обновляем визуализацию без перезагрузки
              if (networkRef.current && data && data.edges) {
                // Удаляем все старые связи
                data.edges.clear();
                // Добавляем новые связи
                newEdges.forEach(edge => data.edges.add(edge));
                // Обновляем визуализацию только edges
                networkRef.current.setData({ nodes: data.nodes, edges: data.edges });
                // Отключаем физику, чтобы узлы не прыгали
                networkRef.current.setOptions({ physics: false });
              }
            } catch (err) {
              console.error("Подробная ошибка при обновлении данных:", err);
              message.error(`Ошибка при обновлении данных: ${err.message}`);
            }
          } catch (e) {
            message.error('Ошибка при удалении связи');
          }
        }}
        title="Удалить связь"
        okText="Удалить"
        cancelText="Отмена"
      >
        <p>Вы уверены, что хотите удалить связь между терминами?</p>
        {selectedEdge && (
          <div>
            <p>Тип связи: {selectedEdge.label || 'Связан'}</p>
          </div>
        )}
      </Modal>

      {/* Модальное окно для создания связи */}
      <Modal
        open={showLinkModal}
        onCancel={() => { 
          setShowLinkModal(false); 
          setSelectedSource(null);
          setSelectedTarget(null);
        }}
        onOk={async () => {
          if (!selectedSource || !selectedTarget || !linkType) return;
          try {
            const res = await fetch(`${API_BASE}/links/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
              },
              body: JSON.stringify({
                source_id: selectedSource,
                target_id: selectedTarget,
                link_type: linkType
              })
            });
            if (!res.ok) throw new Error('Ошибка при создании связи');
            setShowLinkModal(false);
            setSelectedSource(null);
            setSelectedTarget(null);
            setLinkType('related');
            message.success('Связь успешно создана');
            await refreshGraphData();
          } catch (e) {
            message.error('Ошибка при создании связи');
          }
        }}
        title="Создать связь между терминами"
        okText="Создать связь"
        cancelText="Отмена"
      >
        <Form layout="vertical">
          <Form.Item label="Тип связи">
            <Select value={linkType} onChange={setLinkType} style={{ width: '100%' }}>
              <Option value="related">Связан</Option>
              <Option value="synonym">Синоним</Option>
              <Option value="antonym">Антоним</Option>
              <Option value="part_of">Часть</Option>
              <Option value="example">Пример</Option>
              <Option value="uses">Использует</Option>
              <Option value="cause">Причина</Option>
              <Option value="effect">Следствие</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* Модальное окно с описанием дисциплины */}
      <Modal
        open={disciplineModalVisible && !!selectedDiscipline}
        onCancel={() => setDisciplineModalVisible(false)}
        footer={null}
        closeIcon={<CloseOutlined style={{ fontSize: 18, color: '#1890ff' }} />}
        centered
        width={420}
        bodyStyle={{
          background: 'rgba(255,255,255,0.92)',
          borderRadius: 16,
          boxShadow: '0 8px 32px rgba(24,144,255,0.10)',
          padding: 28,
          minHeight: 120,
          backdropFilter: 'blur(2px)',
        }}
        style={{
          borderRadius: 16,
          top: 64,
        }}
        title={null}
        mask={false}
        wrapClassName="discipline-modal-wrapper"
      >
        {(() => {
          const discipline = Array.isArray(disciplines) ? disciplines.find(d => d.id === selectedDiscipline) : null;
          if (!discipline) return null;
          return (
            <div style={{ textAlign: 'left' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
                <InfoCircleOutlined style={{ color: '#1890ff', fontSize: 22, marginRight: 10 }} />
                <span style={{ fontWeight: 600, fontSize: 19 }}>{discipline.name}</span>
              </div>
              <div style={{ color: '#444', fontSize: 15, marginBottom: 10, opacity: 0.95 }}>
                {discipline.description || 'Описание отсутствует.'}
              </div>
              <div style={{ color: '#1890ff', fontSize: 14, opacity: 0.85 }}>
                Здесь представлено описание дисциплины через взаимосвязанные термины
              </div>
            </div>
          );
        })()}
      </Modal>

      {loading && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: 'rgba(255, 255, 255, 0.8)',
          padding: '20px',
          borderRadius: '8px'
        }}>
          <Spin size="large" />
        </div>
      )}
    </div>
  );
};

export default GraphView;