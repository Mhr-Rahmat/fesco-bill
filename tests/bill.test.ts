import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBillLookup, normalizeReference, validReference } from '../src/lib/bill.ts';

test('preserves leading zeros and removes printed separators', () => {
  assert.equal(normalizeReference('00 12345 1234567'), '00123451234567');
  assert.equal(normalizeReference('00-12345-1234567'), '00123451234567');
  assert.equal(validReference('00 12345 1234567'), true);
});
test('accepts Urdu and Arabic numerals without losing zeros', () => {
  assert.equal(normalizeReference('۰۰ ۱۲۳۴۵ ۱۲۳۴۵۶۷'), '00123451234567');
  assert.equal(normalizeReference('٠٠ ١٢٣٤٥ ١٢٣٤٥٦٧'), '00123451234567');
});
test('rejects incomplete numbers, mixed letters, suffixes, and long numbers', () => {
  for (const value of ['', '123', '0012345123456', '001234512345678', '00123451234567 R', '0012345123456X']) assert.equal(validReference(value), false, value);
});

test('reference lookup matches the supplied HTML endpoint and refno query', () => {
  assert.deepEqual(createBillLookup('00 12345 1234567'), { type:'refno', number:'00123451234567', url:'https://bill.pitc.com.pk/fescobill/general?refno=00123451234567' });
  assert.equal(createBillLookup('۰۰ ۱۲۳۴۵ ۱۲۳۴۵۶۷')?.url,'https://bill.pitc.com.pk/fescobill/general?refno=00123451234567');
});

test('customer ID lookup uses appno and preserves leading zeros', () => {
  assert.deepEqual(createBillLookup('00-1234-5678'), { type:'appno', number:'0012345678', url:'https://bill.pitc.com.pk/fescobill/general?appno=0012345678' });
  assert.equal(createBillLookup('٠٠١٢٣٤٥٦٧٨')?.number,'0012345678');
});

test('explicit search modes validate their own identifier instead of silently switching types', () => {
  assert.equal(createBillLookup('0012345678','refno'),null);
  assert.equal(createBillLookup('00123451234567','appno'),null);
  assert.equal(createBillLookup('0012345678','appno')?.type,'appno');
  assert.equal(createBillLookup('00123451234567','refno')?.type,'refno');
});

test('lookup rejects wrong lengths, invalid letters and URL parameter injection without truncating', () => {
  for (const value of ['', '123', '001234567', '00123456789', '001234567890', '0012345678901', '001234512345678', '00123451234567 R', '001234567X', '0012345678&refno=00123451234567']) assert.equal(createBillLookup(value),null,value);
});
