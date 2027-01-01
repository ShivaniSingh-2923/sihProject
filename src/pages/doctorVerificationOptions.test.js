import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_DOCTOR_SPECIALIZATION, DOCTOR_SPECIALIZATIONS } from './doctorVerificationOptions.js';

test('default doctor specialization is a valid selectable value', () => {
    assert.ok(DOCTOR_SPECIALIZATIONS.includes(DEFAULT_DOCTOR_SPECIALIZATION));
    assert.notEqual(DEFAULT_DOCTOR_SPECIALIZATION, '');
});
