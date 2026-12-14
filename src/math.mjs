// All inputs are fixed point. Keep ratios exact until the last display digit.
const scale = 1_000_000_000n;

export function parseInput(raw, kind = 'decimal') {
  const value = raw.trim().replace(',', '.');
  if (!value) throw Error('Enter a value.');
  if (!/^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(value))
    throw Error('Use a non-negative number without grouping or exponents.');
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > 9) throw Error('Use up to 9 decimal places.');
  if (whole.length > 15) throw Error('Use at most 15 digits before the decimal point.');
  const n = BigInt(whole) * scale + BigInt(fraction.padEnd(9, '0'));
  if (kind === 'count' || kind === 'seats') {
    if (value.includes('.')) throw Error('Use a whole number.');
  }
  if (!n && (kind === 'positive' || kind === 'seats')) throw Error('Enter a value above zero.');
  if (kind === 'days' && (n % scale || n < 28n * scale || n > 31n * scale))
    throw Error('Choose a whole number from 28 to 31.');
  return n;
}

function format(n, d, places = 9, min = 0, prefix = '') {
  const rounded = (2n * n * 10n ** BigInt(places) + d) / (2n * d);
  const digits = String(rounded).padStart(places + 1, '0');
  if (n && !rounded) return '< ' + prefix + '0.' + '0'.repeat(places - 1) + '1';
  const whole = BigInt(digits.slice(0, -places)).toLocaleString('en-US');
  const fraction = digits.slice(-places).replace(/0+$/, '').padEnd(min, '0');
  return prefix + whole + (fraction ? '.' + fraction : '');
}

const usd = (n, d, digits = 9) => format(n, d, digits, 2, '$');
const square = scale * scale;
const million = 1_000_000n;

function duration(n, d) {
  if (n < 60n * d) return format(n, d, 6) + ' s';
  let seconds = (2n * n + d) / (2n * d);
  return [[86400n, 'd'], [3600n, 'h'], [60n, 'm'], [1n, 's']]
    .map(([unit, label]) => {
      const value = seconds / unit;
      seconds %= unit;
      return value ? value.toLocaleString('en-US') + label : '';
    }).filter(Boolean).join(' ');
}

// Each calculator returns ordered label/value pairs, with the main result first.
export const calculations = {
  api([input, output, inRate, outRate, reads, readRate, writes, writeRate]) {
    const d = square * million;
    if (reads !== undefined) {
      if (reads + writes > input) throw new RangeError('Cache reads plus writes cannot exceed total input.');
      const ordinary = (input - reads - writes) * inRate;
      const cached = reads * readRate + writes * writeRate;
      const total = ordinary + cached + output * outRate;
      const baseline = input * inRate + output * outRate;
      const premium = writeRate - inRate;
      const saving = inRate - readRate;
      const hits = premium <= 0n ? '0 (no premium)' : saving <= 0n ? 'Never at this rate'
        : ((premium + saving - 1n) / saving).toLocaleString('en-US');
      return [['Total cost', usd(total, d)], ['Ordinary input', usd(ordinary, d)],
        ['Cache reads', usd(reads * readRate, d)], ['Cache writes', usd(writes * writeRate, d)],
        ['Output cost', usd(output * outRate, d)], ['Without caching', usd(baseline, d)],
        total > baseline ? ['Extra cost', usd(total - baseline, d)] : ['Savings', usd(baseline - total, d)],
        ['Hits to cover one write', hits]];
    }
    return [['Total cost', usd(input * inRate + output * outRate, d)],
      ['Input cost', usd(input * inRate, d)], ['Output cost', usd(output * outRate, d)]];
  },
  transfer([size, speed]) {
    const n = size * 8000n;
    return [['Transfer time', duration(n, speed)], ['Total seconds', format(n, speed, 6)],
      ['Throughput', format(speed, scale * 8n) + ' MB/s']];
  },
  storage([gb, rate]) {
    return [['Monthly cost', usd(gb * rate, square)], ['Annual cost', usd(gb * rate * 12n, square)]];
  },
  size([gb]) {
    return [['Gibibytes', format(gb, 1073741824n) + ' GiB'],
      ['Megabytes', format(gb, million) + ' MB'], ['Bytes', format(gb, 1n)]];
  },
  subscription([price, seats]) {
    return [['Monthly cost', usd(price * seats, square, 2)],
      ['Annual cost', usd(price * seats * 12n, square, 2)],
      ['Annual per seat', usd(price * 12n, scale, 2)]];
  },
  egress([gb, included, rate]) {
    const billed = gb > included ? gb - included : 0n;
    return [['Monthly cost', usd(billed * rate, square)],
      ['Billable data', format(billed, scale) + ' GB'],
      ['Covered by allowance', format(gb - billed, scale) + ' GB']];
  },
  video([minutes, bitrate, audio]) {
    const bits = minutes * (bitrate * 1000n + audio) * 60n * 1000n;
    return [['Estimated size', format(bits, 8n * square * scale) + ' GB'],
      ['Megabytes', format(bits, 8n * square * million) + ' MB'],
      ['Combined bitrate', format(bitrate * 1000n + audio, scale * 1000n) + ' Mbps']];
  },
  requests([users, calls, days]) {
    const total = users * calls * days;
    return [['Monthly requests', format(total, square * scale)],
      ['Requests per day', format(users * calls, square)],
      ['Average per second', format(users * calls, 86400n * square)]];
  }
};
