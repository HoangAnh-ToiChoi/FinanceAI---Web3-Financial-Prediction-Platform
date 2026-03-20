import axios from 'axios';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export const callAIService = async (endpoint: string, data?: any) => {
  try {
    const response = await axios({
      method: data ? 'POST' : 'GET',
      url: `${AI_SERVICE_URL}${endpoint}`,
      data,
      timeout: 30000
    });
    return response.data;
  } catch (error: any) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error('AI Service is not running. Please start velo-ai service.');
    }
    throw new Error(error.response?.data?.detail || error.message);
  }
};
