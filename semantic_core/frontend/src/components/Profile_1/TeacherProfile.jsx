import React, { useEffect } from 'react';
import { Form, Input, Button, Select, Card, Descriptions } from 'antd';
const { Option } = Select;

const TeacherProfile = ({ form, saving, onSave, onCancel, specialties, profile }) => {
  useEffect(() => {
    if (profile) {
      form.setFieldsValue({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        patronymic: profile.patronymic || '',
        specialty: profile.specialty ? profile.specialty.id : undefined,
      });
    }
  }, [profile, form]);

  return (
    <div>
      <Form form={form} layout="vertical" onFinish={onSave} style={{ marginTop: 8 }}>
        <Form.Item label="Имя" name="first_name" rules={[{ required: true, message: 'Пожалуйста, введите имя' }]}> <Input placeholder="Имя" /> </Form.Item>
        <Form.Item label="Фамилия" name="last_name" rules={[{ required: true, message: 'Пожалуйста, введите фамилию' }]}> <Input placeholder="Фамилия" /> </Form.Item>
        <Form.Item label="Отчество" name="patronymic"> <Input placeholder="Отчество" /> </Form.Item>
        <Form.Item label="Специальность" name="specialty" rules={[{ required: true, message: 'Пожалуйста, выберите специальность' }]}> <Select placeholder="Выберите специальность"> {specialties.map(s => (<Option key={s.id} value={s.id}>{s.name}</Option>))} </Select> </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={saving} style={{ width: 180, fontWeight: 500, fontSize: 16, marginRight: 12 }}>Сохранить</Button>
          <Button onClick={onCancel} style={{ width: 180, fontWeight: 500, fontSize: 16 }}>Отмена</Button>
        </Form.Item>
      </Form>
      {profile && (
        <Card style={{ marginTop: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderRadius: 8 }}>
          <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 15 }}>История активности</h3>
          <p>Последнее добавление: {profile.last_added_term ? profile.last_added_term.name : 'Нет данных'}</p>
        </Card>
      )}
    </div>
  );
};

export default TeacherProfile; 