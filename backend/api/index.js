import 'reflect-metadata';
import { createNestApp } from '../dist/app.factory.js';

let cachedHandlerPromise;

async function getHandler() {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = createNestApp().then((app) =>
      app.getHttpAdapter().getInstance(),
    );
  }
  return cachedHandlerPromise;
}

export default async function handler(req, res) {
  const expressApp = await getHandler();
  return expressApp(req, res);
}
