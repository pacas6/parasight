import { postFormData } from './http';

function appendString(formData, key, value) {
  if (value === undefined || value === null) return;
  formData.append(key, String(value));
}

export async function apiCreateReport({ userId, description, type, lat, lon, file }) {
  const formData = new FormData();

  appendString(formData, 'userId', userId);
  appendString(formData, 'description', description);
  appendString(formData, 'type', type);
  appendString(formData, 'lat', lat);
  appendString(formData, 'lon', lon);

  if (file) {
    formData.append('file', {
      uri: file.uri,
      name: file.fileName || file.name || `report_${Date.now()}.jpg`,
      type: file.mimeType || file.type || 'image/jpeg',
    });
  }

  return postFormData('/api/map/reports', formData);
}
