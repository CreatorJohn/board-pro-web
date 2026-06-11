import { Hono } from 'hono';

const app = new Hono();

app.get('/', (c) => {
  return c.text('Board Pro API is running!');
});

export default {
  port: 3000,
  fetch: app.fetch,
};
