import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createAuthRateLimiter } from './authRateLimit.js';

test('authentication rate limiters reject repeated requests per IP', async (t) => {
  const app = express();
  for (const route of ['/login', '/signup']) {
    app.post(route, createAuthRateLimiter({ limit: 2, message: 'Too many requests.' }), (_request, response) => {
      response.sendStatus(200);
    });
  }

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  for (const route of ['/login', '/signup']) {
    assert.equal((await fetch(`${baseUrl}${route}`, { method: 'POST' })).status, 200);
    assert.equal((await fetch(`${baseUrl}${route}`, { method: 'POST' })).status, 200);
    const limited = await fetch(`${baseUrl}${route}`, { method: 'POST' });
    assert.equal(limited.status, 429);
    assert.deepEqual(await limited.json(), { error: 'Too many requests.' });
  }
});
