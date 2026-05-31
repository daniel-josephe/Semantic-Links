import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Space, Popconfirm, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, LinkOutlined } from '@ant-design/icons';

const { Option } = Select;

const TermManagement = () => {
    const [terms, setTerms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingTerm, setEditingTerm] = useState(null);
    const [form] = Form.useForm();
    const [disciplines, setDisciplines] = useState([]);
    const [courses, setCourses] = useState([]);
    const [specialties, setSpecialties] = useState([]);
    const [linksModalVisible, setLinksModalVisible] = useState(false);
    const [selectedTerm, setSelectedTerm] = useState(null);
    const [allTerms, setAllTerms] = useState([]);
    const [links, setLinks] = useState([]);
    const [linkTarget, setLinkTarget] = useState(null);
    const [linkType, setLinkType] = useState('related');
    const [linksLoading, setLinksLoading] = useState(false);
    const [bothubTerms, setBothubTerms] = useState([]);
    const [aiLoading, setAiLoading] = useState(false);
    const [coursesList, setCoursesList] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [filterDiscipline, setFilterDiscipline] = useState(null);
    const [filterCourse, setFilterCourse] = useState(null);
    const [filterSpecialty, setFilterSpecialty] = useState(null);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [total, setTotal] = useState(0);

    const colors = {
        related: '#7fff7f',    // зелёный
        synonym: '#7fdbff',    // голубой
        antonym: '#ff7f7f',    // красный
        part_of: '#b97fff',    // фиолетовый
        example: '#ffb347',    // оранжевый
        uses: '#3498db',       // синий
        cause: '#ffe066',      // жёлтый
        effect: '#ff66b2'      // розовый
    };
    const labels = {
        related: 'Связан',
        example: 'Пример',
        synonym: 'Синоним',
        antonym: 'Антоним',
        part_of: 'Часть',
        uses: 'Использует',
        cause: 'Причина',
        effect: 'Следствие'
    };

    useEffect(() => {
        fetchTerms();
        fetchCategories();
        fetchAllTerms();
        fetchCourses();
    }, []);

    const fetchTerms = async () => {
        try {
            setLoading(true);
            const response = await fetch('http://127.0.0.1:8000/api/terms/', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (!response.ok) {
                throw new Error('Ошибка при загрузке терминов');
            }

            const data = await response.json();
            setTerms(data);
            setTotal(data.length);
        } catch (error) {
            message.error('Ошибка при загрузке терминов');
            console.error('Fetch error:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const [disciplinesRes, coursesRes, specialtiesRes] = await Promise.all([
                fetch('http://127.0.0.1:8000/api/disciplines/', {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                }),
                fetch('http://127.0.0.1:8000/api/courses/', {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                }),
                fetch('http://127.0.0.1:8000/api/specialties/', {
                    headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
                })
            ]);

            const [disciplinesData, coursesData, specialtiesData] = await Promise.all([
                disciplinesRes.json(),
                coursesRes.json(),
                specialtiesRes.json()
            ]);

            if (Array.isArray(disciplinesData)) setDisciplines(disciplinesData);
            if (Array.isArray(coursesData)) setCourses(coursesData);
            if (Array.isArray(specialtiesData)) setSpecialties(specialtiesData);
        } catch (error) {
            message.error('Ошибка при загрузке категорий');
            console.error('Categories fetch error:', error);
        }
    };

    const fetchAllTerms = async () => {
        try {
            const response = await fetch('http://127.0.0.1:8000/api/terms/?page_size=1000', { // Fetch all terms for links
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (response.ok) {
                const data = await response.json();
                if (Array.isArray(data.results)) setAllTerms(data.results);
                else if (Array.isArray(data)) setAllTerms(data);
            }
        } catch (e) {}
    };

    const fetchCourses = async () => {
        try {
            const response = await fetch('http://127.0.0.1:8000/api/courses/', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (response.ok) {
                const data = await response.json();
                setCoursesList(data);
            }
        } catch (e) {}
    };

    const getCourseName = (courseId) => {
        const found = coursesList.find(c => c.id === courseId);
        return found ? found.name : '';
    };

    const handleAdd = () => {
        setEditingTerm(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record) => {
        setEditingTerm(record);
        form.setFieldsValue({
            name: record.name,
            definition: record.definition,
            discipline_id: record.discipline ? record.discipline.id : null,
            course_id: record.course ? record.course.id : null,
            specialty_id: record.specialty ? record.specialty.id : null,
        });
        setModalVisible(true);
    };

    const handleDelete = async (id) => {
        try {
            const response = await fetch(`http://127.0.0.1:8000/api/terms/${id}/`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });

            if (!response.ok) {
                throw new Error('Ошибка при удалении');
            }

            message.success('Термин успешно удален');
            fetchTerms();
        } catch (error) {
            message.error('Ошибка при удалении термина');
            console.error('Delete error:', error);
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            const method = editingTerm ? 'PUT' : 'POST';
            const url = editingTerm
                ? `http://127.0.0.1:8000/api/terms/${editingTerm.id}/`
                : 'http://127.0.0.1:8000/api/terms/';

            const payload = {
                name: values.name,
                definition: values.definition,
                discipline_id: values.discipline_id,
                course_id: values.course_id,
                specialty_id: values.specialty_id
            };

            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Backend error data (Submit):', errorData);
                if (errorData.non_field_errors && errorData.non_field_errors.includes('Термин должен быть связан хотя бы с одним из: курс, дисциплина или специальность')) {
                    message.error('Ошибка сохранения: Термин должен быть связан хотя бы с одним из: курс, дисциплина или специальность');
                } else {
                    message.error(errorData.detail || 'Ошибка при сохранении');
                }
                throw new Error(errorData.detail || 'Ошибка при сохранении');
            }

            message.success(`Термин успешно ${editingTerm ? 'обновлен' : 'добавлен'}`);
            setModalVisible(false);
            fetchTerms(); // Refresh terms list
        } catch (error) {
            console.error('Ошибка при отправке формы:', error);
            if (error.errorFields) {
                console.log('Ошибки валидации формы:', error.errorFields);
            } else {
                message.error(error.message || `Ошибка при ${editingTerm ? 'обновлении' : 'добавлении'} термина`);
            }
        }
    };

    const openLinksModal = async (term) => {
        setSelectedTerm(term);
        setLinksModalVisible(true);
        setLinksLoading(true);
        try {
            // Получаем все связи
            const response = await fetch('http://127.0.0.1:8000/api/links/', {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (response.ok) {
                const data = await response.json();
                // Фильтруем связи, где выбранный термин — source или target
                const filteredLinks = data.filter(
                    link => link.source.id === term.id || link.target.id === term.id
                );
                setLinks(filteredLinks);
            } else {
                setLinks([]);
            }
        } catch (e) {
            setLinks([]);
        } finally {
            setLinksLoading(false);
        }
    };

    const handleAddLink = async () => {
        if (!selectedTerm || !linkTarget) return;
        try {
            const response = await fetch('http://127.0.0.1:8000/api/links/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    source_id: selectedTerm.id,
                    target_id: linkTarget,
                    link_type: linkType
                })
            });
            if (response.ok) {
                message.success('Связь добавлена');
                setLinkTarget(null);
                setLinkType('related');
                openLinksModal(selectedTerm);
                fetchTerms();
            } else {
                const errorData = await response.json();
                console.error('Backend error data (Add Link):', JSON.stringify(errorData, null, 2));
                if (
                    (typeof errorData.error === 'string' && errorData.error.includes('Такая связь уже существует')) ||
                    (errorData.detail && errorData.detail.includes('Такая связь уже существует'))
                ) {
                    message.error('Такая связь уже существует!');
                } else {
                    message.error(
                        errorData.detail ||
                        errorData.error ||
                        (Array.isArray(errorData) ? errorData.join(', ') : 'Ошибка при добавлении связи')
                    );
                }
            }
        } catch (e) {
            message.error('Ошибка при добавлении связи');
        }
    };

    const handleDeleteLink = async (linkId) => {
        try {
            const response = await fetch(`http://127.0.0.1:8000/api/links/${linkId}/`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (response.ok) {
                message.success('Связь удалена');
                openLinksModal(selectedTerm);
            } else {
                 const errorData = await response.json();
                 message.error(errorData.detail || 'Ошибка при удалении связи');
            }
        } catch (e) {
            message.error('Ошибка при удалении связи');
        }
    };

    // Фильтрация и поиск
    const filteredTerms = terms.filter(term => {
        // Поиск по названию и определению
        const matchesSearch =
            (!searchText ||
                (term.name && term.name.toLowerCase().includes(searchText.toLowerCase())) ||
                (term.definition && term.definition.toLowerCase().includes(searchText.toLowerCase())));
        // Фильтр по дисциплине
        const matchesDiscipline = !filterDiscipline || (term.discipline && term.discipline.id === filterDiscipline);
        // Фильтр по курсу
        const matchesCourse = !filterCourse || (term.course && term.course.id === filterCourse) || (term.course === filterCourse);
        // Фильтр по специальности
        const matchesSpecialty = !filterSpecialty || (term.specialty && term.specialty.id === filterSpecialty);
        return matchesSearch && matchesDiscipline && matchesCourse && matchesSpecialty;
    });

    const columns = [
        {
            title: 'Название',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: 'Определение',
            dataIndex: 'definition',
            key: 'definition',
        },
        {
            title: 'Дисциплина',
            dataIndex: ['discipline', 'name'],
            key: 'discipline_name',
        },
        {
            title: 'Курс',
            key: 'course_name',
            render: (record) => {
                if (record.course && record.course.name) return record.course.name;
                if (record.course && typeof record.course === 'number') return getCourseName(record.course);
                if (record.course_id) return getCourseName(record.course_id);
                return '';
            }
        },
        {
            title: 'Специальность',
            dataIndex: ['specialty', 'name'],
            key: 'specialty_name',
        },
        {
            title: 'Действия',
            key: 'actions',
            render: (_, record) => (
                <Space size="middle">
                    <Button type="primary" icon={<EditOutlined />} onClick={() => handleEdit(record)} />
                    <Button type="primary" icon={<LinkOutlined />} onClick={() => openLinksModal(record)} />
                    <Popconfirm
                        title="Вы уверены, что хотите удалить этот термин?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Да"
                        cancelText="Нет"
                    >
                        <Button type="primary" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    const handleTableChange = (newPagination) => {
        setPage(newPagination.current);
        setPageSize(newPagination.pageSize);
        fetchTerms();
    };

    return (
        <div style={{ 
            padding: '24px',
            backgroundColor: '#fff',
            borderRadius: '8px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            marginTop: 0
        }}>
            <h2>Управление терминами</h2>
            <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAdd}
                style={{ marginBottom: '16px' }}
            >
                Добавить термин
            </Button>
            <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                <Input
                    placeholder="Поиск по названию или определению"
                    value={searchText}
                    onChange={e => setSearchText(e.target.value)}
                    style={{ width: 260 }}
                />
                <Select
                    placeholder="Фильтр по дисциплине"
                    allowClear
                    value={filterDiscipline}
                    onChange={setFilterDiscipline}
                    style={{ width: 180 }}
                >
                    {disciplines.map(d => <Option key={d.id} value={d.id}>{d.name}</Option>)}
                </Select>
                <Select
                    placeholder="Фильтр по курсу"
                    allowClear
                    value={filterCourse}
                    onChange={setFilterCourse}
                    style={{ width: 180 }}
                >
                    {coursesList.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
                </Select>
                <Select
                    placeholder="Фильтр по специальности"
                    allowClear
                    value={filterSpecialty}
                    onChange={setFilterSpecialty}
                    style={{ width: 180 }}
                >
                    {specialties.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                </Select>
                <Button onClick={() => { setSearchText(''); setFilterDiscipline(null); setFilterCourse(null); setFilterSpecialty(null); }}>Сбросить фильтры</Button>
            </div>
            <div style={{ textAlign: 'center' }}>
                <style>{`
                    .ant-table-pagination {
                        display: flex !important;
                        justify-content: center !important;
                    }
                    .ant-pagination-options {
                        margin-left: 16px !important;
                    }
                `}</style>
                <Table
                    columns={columns}
                    dataSource={filteredTerms}
                    rowKey="id"
                    pagination={{
                        pageSize: pageSize,
                        current: page,
                        total: total,
                        showSizeChanger: true,
                        pageSizeOptions: [5, 10, 20, 50],
                        position: ['bottomCenter'],
                    }}
                    loading={loading}
                    scroll={{ x: 'max-content' }}
                    onChange={handleTableChange}
                />
            </div>

            <Modal
                title={editingTerm ? "Редактировать термин" : "Добавить термин"}
                open={modalVisible}
                onOk={handleSubmit}
                onCancel={() => setModalVisible(false)}
                width={800}
            >
                <Form
                    form={form}
                    layout="vertical"
                >
                    <Form.Item
                        name="name"
                        label="Название"
                        rules={[{ required: true, message: 'Пожалуйста, введите название термина' }]
                    }
                    >
                        <Input />
                    </Form.Item>

                    <Form.Item
                        name="definition"
                        label="Определение"
                        rules={[{ required: true, message: 'Пожалуйста, введите определение' }]}
                    >
                        <Input.TextArea rows={4} />
                    </Form.Item>

                    <Form.Item
                        name="discipline_id"
                        label="Дисциплина"
                    >
                        <Select placeholder="Выберите дисциплину" allowClear>
                            {Array.isArray(disciplines) && disciplines.map(d => <Option key={d.id} value={d.id}>{d.name}</Option>)}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="specialty_id"
                        label="Специальность"
                    >
                        <Select placeholder="Выберите специальность" allowClear>
                            {Array.isArray(specialties) && specialties.map(s => <Option key={s.id} value={s.id}>{s.name}</Option>)}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        name="course_id"
                        label="Курс"
                    >
                        <Select placeholder="Выберите курс" allowClear>
                            {Array.isArray(coursesList) && coursesList.map(c => <Option key={c.id} value={c.id}>{c.name}</Option>)}
                        </Select>
                    </Form.Item>

                </Form>
            </Modal>

            <Modal
                title="Управление связями"
                open={linksModalVisible}
                onCancel={() => setLinksModalVisible(false)}
                footer={null}
                width={800}
            >
                {selectedTerm && (
                    <div>
                        <h3>Термин: {selectedTerm.name}</h3>
                        <div style={{ marginBottom: 16 }}>
                            <Select
                                style={{ width: 200, marginRight: 8 }}
                                placeholder="Выберите термин"
                                value={linkTarget}
                                onChange={setLinkTarget}
                                showSearch
                                filterOption={(input, option) =>
                                    option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                                }
                            >
                                {Array.isArray(allTerms) && allTerms
                                    .filter(term => term.id !== selectedTerm.id)
                                    .map(term => (
                                        <Option key={term.id} value={term.id}>
                                            {term.name}
                                        </Option>
                                    ))}
                            </Select>
                            <Select
                                style={{ width: 200, marginRight: 8 }}
                                value={linkType}
                                onChange={setLinkType}
                            >
                                <Option value="related">Связан с</Option>
                                <Option value="example">Пример</Option>
                                <Option value="synonym">Синоним</Option>
                                <Option value="antonym">Аноним</Option>
                                <Option value="part_of">Часть</Option>
                                <Option value="uses">Использует</Option>
                                <Option value="cause">Причина</Option>
                                <Option value="effect">Следствие</Option>
                            </Select>
                            <Button
                                type="primary"
                                onClick={handleAddLink}
                                disabled={!linkTarget}
                            >
                                Добавить связь
                            </Button>
                        </div>

                        <Table
                            columns={[
                                {
                                    title: 'Тип связи',
                                    dataIndex: 'link_type',
                                    key: 'link_type',
                                    render: (type) => {
                                        return (
                                            <Tag color={colors[type] || 'default'} style={{ color: '#222', fontWeight: 400, fontFamily: 'inherit', fontSize: 14 }}>
                                                {labels[type] || type}
                                            </Tag>
                                        );
                                    }
                                },
                                {
                                    title: 'Связанный термин',
                                    key: 'related_term',
                                    render: (record) => {
                                        if (!record.source || !record.target) return '';
                                        const related = record.source.id === selectedTerm.id ? record.target : record.source;
                                        return related.name;
                                    }
                                },
                                {
                                    title: 'Действия',
                                    key: 'actions',
                                    render: (_, record) => (
                                        <Button
                                            danger
                                            icon={<DeleteOutlined />}
                                            onClick={() => handleDeleteLink(record.id)}
                                        >
                                            Удалить
                                        </Button>
                                    )
                                }
                            ]}
                            dataSource={links}
                            rowKey="id"
                            loading={linksLoading}
                        />
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default TermManagement; 


