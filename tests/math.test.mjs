import test from 'node:test';
import assert from 'node:assert/strict';
import { tools } from '../src/catalog.mjs';
import { parseInput, calculations } from '../src/math.mjs';

function run(key, ...values) {
  const inputs = tools[key].fields.map(([, initial, kind], i) => parseInput(values[i] ?? initial, kind));
  return calculations[key](inputs).map(([, value]) => value);
}

const defaults = {
  api: ['$0.18', '$0.10', '$0.08'],
  transfer: ['1m 20s', '80', '12.5 MB/s'],
  storage: ['$2.30', '$27.60'],
  size: ['0.931322575 GiB', '1,000 MB', '1,000,000,000'],
  subscription: ['$10.00', '$120.00', '$120.00'],
  egress: ['$22.50', '250 GB', '100 GB'],
  video: ['0.6096 GB', '609.6 MB', '8.128 Mbps'],
  requests: ['360,000', '12,000', '0.138888889']
};
for (const key of Object.keys(tools)) {
  test(key + ' example', () => assert.deepEqual(run(key), defaults[key]));
}

test('invalid syntax, overflow and excess precision', () => {
  for (const bad of ['', ' ', '-2', 'NaN', 'Infinity', '1e308', '1,200.99', '.', '0.1234567891', '1'.repeat(16)])
    assert.throws(() => parseInput(bad), Error, bad);
});

test('whole units, days and strictly positive denominators', () => {
  assert.throws(() => run('api', '1.5'));
  assert.throws(() => run('api', '1,000'));
  assert.throws(() => run('subscription', '12', '0'));
  assert.throws(() => run('subscription', '12', '1.5'));
  assert.throws(() => run('transfer', '10', '0'));
  for (const days of ['27', '29.9', '32']) assert.throws(() => run('requests', '4', '1', days));
  assert.equal(run('requests', '4', '1.25', '29')[0], '145');
});

test('round once for each period and preserve small nonzero amounts', () => {
  assert.deepEqual(run('subscription', '1.005', '1'), ['$1.01', '$12.06', '$12.06']);
  assert.equal(run('api', '1', '0', '0.000000001', '0')[0], '< $0.000000001');
  assert.equal(run('storage', '0,1', '0.2')[0], '$0.02');
  assert.equal(run('storage', '999999999999999', '999999999999999')[0], '$999,999,999,999,998,000,000,000,000,001.00');
});

test('zero cost, full allowance, free and silent inputs', () => {
  assert.equal(run('api', '0', '0')[0], '$0.00');
  assert.deepEqual(run('egress', '50', '100'), ['$0.00', '0 GB', '50 GB']);
  assert.equal(run('egress', '100', '100')[0], '$0.00');
  assert.equal(run('video', '10', '8', '0')[0], '0.6 GB');
});

test('binary boundaries and time units', () => {
  assert.equal(run('size', '1.073741824')[0], '1 GiB');
  assert.equal(run('size', '0.000000001')[2], '1');
  assert.equal(run('transfer', '0', '10')[0], '0 s');
  assert.equal(run('transfer', '10.8', '1')[0], '1d');
  assert.equal(run('transfer', '0.44999', '1')[0], '1h');
});

test('cache pricing counts each token once and separates cost from savings', () => {
  const cache = (...values) => Object.fromEntries(calculations.api(values.map(v => parseInput(String(v)))));
  const example = cache(100000, 20000, 1, 4, 60000, 0.1, 10000, 1.25);
  assert.equal(example['Total cost'], '$0.1285');
  assert.equal(example.Savings, '$0.0515');
  assert.equal(example['Hits to cover one write'], '1');
  const loss = cache(1000000, 0, 1, 0, 0, 0.5, 1000000, 2.1);
  assert.equal(loss['Extra cost'], '$1.10');
  assert.equal(loss['Hits to cover one write'], '3');
  assert.equal(cache(10, 0, 1, 0, 10, 1, 0, 2)['Hits to cover one write'], 'Never at this rate');
  assert.equal(cache(10, 0, 1, 0, 0, 0, 0, 1)['Hits to cover one write'], '0 (no premium)');
  assert.throws(() => cache(99, 0, 1, 0, 50, 0, 50, 1), /cannot exceed/);
});
