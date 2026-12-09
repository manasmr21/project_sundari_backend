import { Hono } from 'hono'
import routes from './routes'
import { HTTPException } from 'hono/http-exception'
import { cors } from 'hono/cors';

export type Bindings = CloudflareBindings;

const app = new Hono<{ Bindings: Bindings }>()

const corsOptions = {
  origin: "*",
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
};

app.use(cors(corsOptions));

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.route("/api/v1", routes);

app.onError((error, c) => {
  if (error instanceof HTTPException) {
    return c.json({ success: false, message: error.message }, error.status);
  }
  return c.json({ success: false, message: error.message || 'Internal Server Error' }, (error as any).status || 500)
})

export default app
