import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const chatApi = {
  sendMessage: async (message: string, model?: string) => {
    const response = await apiClient.post('/chat/', { message, model });
    return response.data;
  },
};

export const ragApi = {
  uploadDocument: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await apiClient.post('/rag/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  
  askQuestion: async (query: string) => {
    const response = await apiClient.post('/rag/ask', { query });
    return response.data;
  },
};
