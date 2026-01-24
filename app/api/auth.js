import { postFormData, postJson } from './http';

export async function apiRegister({ username, email, passwordHash, isLocationShared, file }) {
  const form = new FormData();
  form.append('username', username);
  form.append('email', email);
  form.append('passwordHash', passwordHash);
  form.append('isLocationShared', String(isLocationShared));

  if (file) {
    // React Native expects { uri, name, type }
    form.append('file', file);
  }

  return postFormData('/api/auth/register', form);
}

export async function apiLogin({ email, passwordHash }) {
  return postJson('/api/auth/login', {
    email,
    passwordHash,
  });
}
