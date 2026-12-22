import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLocalConfig, isLocalRequest, hasLocalCredential } from '../src/local-security.mjs';

const key = 'example-only-local-key';
const config = { host: '127.0.0.1', port: 8080, apiKey: key };
test('valid loopback config', () => assert.doesNotThrow(() => validateLocalConfig(config)));
test('unsafe bind rejected', () => assert.throws(() => validateLocalConfig({...config, host:'0.0.0.0'})));
test('short or missing key rejected', () => {
  for (const apiKey of ['', undefined, 'short', 'YOUR_LOCAL_API_KEY']) assert.throws(() => validateLocalConfig({...config, apiKey}));
});
test('invalid port rejected', () => {
  for (const port of [0, 65536, 2.5, NaN]) assert.throws(() => validateLocalConfig({...config, port}));
});
test('ordinary local requests accepted', () => {
  assert.ok(isLocalRequest({host:'127.0.0.1:8080'}, 8080));
  assert.ok(isLocalRequest({host:'localhost:8080', origin:'http://localhost:8080','sec-fetch-site':'same-origin'}, 8080));
});
test('non-local and cross-origin requests rejected', () => {
  assert.equal(isLocalRequest({host:'example.test:8080'}, 8080), false);
  assert.equal(isLocalRequest({host:'localhost:8080',origin:'https://example.test'}, 8080), false);
  assert.equal(isLocalRequest({host:'localhost:8080','sec-fetch-site':'cross-site'}, 8080), false);
  assert.equal(isLocalRequest({host:'localhost:8080',origin:'null'}, 8080), false);
});
test('local credential required', () => {
  assert.equal(hasLocalCredential({}, key), false);
  assert.equal(hasLocalCredential({authorization:'Bearer incorrect'}, key), false);
  assert.equal(hasLocalCredential({'x-api-key':key}, ''), false);
});
test('valid local credentials accepted', () => {
  assert.ok(hasLocalCredential({authorization:'Bearer '+key}, key));
  assert.ok(hasLocalCredential({'x-api-key':key}, key));
  assert.ok(hasLocalCredential({authorization:'Basic ' + Buffer.from('local:'+key).toString('base64')}, key));
});
