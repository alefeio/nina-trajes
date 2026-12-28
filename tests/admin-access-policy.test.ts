import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminRequestOriginAllowed, trustedAdminOrigins } from '../src/server/admin-access-policy.ts';

const env = { NODE_ENV: 'test' as const, NEXTAUTH_URL: 'http://127.0.0.1:3143', VERCEL_ENV: 'preview', VERCEL_URL: 'preview.example.test' };
test('origin allowlist is server-configured and never accepts unknown origins', () => {
    assert.deepEqual([...trustedAdminOrigins(env)].sort(), ['http://127.0.0.1:3143','https://preview.example.test']);
    assert.equal(adminRequestOriginAllowed('POST','http://127.0.0.1:3143','same-origin',env),true);
    assert.equal(adminRequestOriginAllowed('DELETE','https://preview.example.test',undefined,env),true);
    for (const origin of [undefined,'null','https://attacker.example','http://127.0.0.1:3144',['http://127.0.0.1:3143']]) {
        assert.equal(adminRequestOriginAllowed('POST',origin,'same-origin',env),false);
    }
    assert.equal(adminRequestOriginAllowed('POST','http://nonloopback.test',undefined,{NODE_ENV:'test',NEXTAUTH_URL:'http://nonloopback.test'}),false);
    assert.equal(adminRequestOriginAllowed('POST','https://ninatrajes.com.br','same-origin',{NODE_ENV:'production',VERCEL_ENV:'production'}),true);
});
test('cross-site or sibling-site requests cannot mutate or read protected endpoints', () => {
    for (const method of ['GET','POST','PUT','DELETE']) {
        for (const site of ['cross-site','same-site']) assert.equal(adminRequestOriginAllowed(method,'http://127.0.0.1:3143',site,env),false);
    }
    assert.equal(adminRequestOriginAllowed('GET',undefined,undefined,env),true);
    assert.equal(adminRequestOriginAllowed('GET','https://attacker.example',undefined,env),false);
});
