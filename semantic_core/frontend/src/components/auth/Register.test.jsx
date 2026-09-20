import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { message } from 'antd';
import Register from './Register';

beforeEach(() => {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    addListener: jest.fn(),
    removeListener: jest.fn(),
  }));
});

afterEach(() => {
  jest.restoreAllMocks();
  delete global.fetch;
});

test('registration submits a student account without a role selector', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true });
  jest.spyOn(message, 'success').mockImplementation(() => {});
  const onSuccess = jest.fn();
  render(<Register onSuccess={onSuccess} />);

  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(screen.getByText(/Права преподавателя назначает администратор/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Имя пользователя'), { target: { value: 'student' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'student@example.test' } });
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'Secure-passphrase!123' } });
  fireEvent.change(screen.getByLabelText('Подтвердите пароль'), { target: { value: 'Secure-passphrase!123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

  await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
  expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({
    username: 'student', email: 'student@example.test', password: 'Secure-passphrase!123',
  });
});
