process.env.JWT_SECRET = 'test_secret_that_is_long_enough_for_jest';
process.env.CLIENT_URL = 'http://localhost:5173';

const request = require('supertest');
const app = require('../src/app');

describe('Employee Onboarding API', () => {
  test('GET /api/health returns service status', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  test('protected dashboard rejects requests without a token', async () => {
    const response = await request(app).get('/api/dashboard');
    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/authentication/i);
  });

  test('registration rejects missing required fields', async () => {
    const response = await request(app).post('/api/auth/register').send({ name: 'Test' });
    expect(response.status).toBe(400);
  });

  test('login rejects missing credentials', async () => {
    const response = await request(app).post('/api/auth/login').send({});
    expect(response.status).toBe(400);
  });

  test('AI endpoint rejects an empty question before contacting Gemini', async () => {
    const response = await request(app)
      .post('/api/ai/ask')
      .set('Authorization', 'Bearer ' + require('jsonwebtoken').sign({ id: 'test' }, process.env.JWT_SECRET))
      .send({ question: '   ' });
    expect(response.status).toBe(400);
  });

  test('resources endpoint requires authentication', async () => {
    const response = await request(app).get('/api/resources');
    expect(response.status).toBe(401);
  });
});
