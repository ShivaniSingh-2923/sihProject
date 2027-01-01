import test from 'node:test';
import assert from 'node:assert/strict';
import { getSessionExpiryNavigation, getSessionExpiryReturnPath, shouldRedirectForExpiredSession } from './sessionExpiry.js';

test('only authenticated protected requests treat 401 as session expiry', () => {
    assert.equal(shouldRedirectForExpiredSession({ status: 401, token: 'token', path: '/victim/journal' }), true);
    assert.equal(shouldRedirectForExpiredSession({ status: 401, token: 'token', path: '/auth/login' }), false);
    assert.equal(shouldRedirectForExpiredSession({ status: 401, token: '', path: '/victim/journal' }), false);
    assert.equal(shouldRedirectForExpiredSession({ status: 403, token: 'token', path: '/victim/journal' }), false);
});

test('session expiry chooses the correct login and only returns to the matching role path', () => {
    assert.deepEqual(getSessionExpiryNavigation('VICTIM', '/victim/journal'), {
        loginPath: '/victim/login',
        returnTo: '/victim/journal'
    });
    assert.deepEqual(getSessionExpiryNavigation('DOCTOR', '/doctor/cases'), {
        loginPath: '/doctor/login',
        returnTo: '/doctor/cases'
    });
    assert.deepEqual(getSessionExpiryNavigation('ADMIN', '/admin'), {
        loginPath: '/admin/login',
        returnTo: '/admin'
    });
    assert.deepEqual(getSessionExpiryNavigation('DOCTOR', '/victim/journal'), {
        loginPath: '/doctor/login',
        returnTo: null
    });
    assert.equal(getSessionExpiryReturnPath('VICTIM', '/victim/login'), null);
});

test('auth flows without a returnTo path do not throw for supported roles', async (t) => {
    for (const role of ['VICTIM', 'DOCTOR', 'ADMIN']) {
        await t.test(role, () => {
            assert.equal(getSessionExpiryReturnPath(role, undefined), null);
        });
    }
});
