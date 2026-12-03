/**
 * Pure-JS UART / RS-232 serial communication physics & protocol engine.
 * Faithful to 14_TTNOiTIEP.pdf & Outline Part 2 (Q4, Q9, Q20) + Part 3 (Q12–Q16).
 */

export const UART_PRESETS = {
  p2_q4: {
    name: "Đề cương P2-04: Ký tự 'b' (62h), 7-E-1, 9600 baud",
    charHex: '62', baud: 9600, dataBits: 7, parity: 'even', stopBits: 1,
    injectParityError: false, injectFramingError: false
  },
  p2_q9: {
    name: "Đề cương P2-09: Ký tự 'C' (43h), 7-E-2, 9600 baud",
    charHex: '43', baud: 9600, dataBits: 7, parity: 'even', stopBits: 2,
    injectParityError: false, injectFramingError: false
  },
  p3_q14: {
    name: "Đề cương P3-14: Ký tự 'H' (48h), 8-N-1, 4800 baud",
    charHex: '48', baud: 4800, dataBits: 8, parity: 'none', stopBits: 1,
    injectParityError: false, injectFramingError: false
  },
  error_demo: {
    name: "Minh họa lỗi Parity & Framing (nhiễu đường truyền)",
    charHex: '62', baud: 9600, dataBits: 7, parity: 'even', stopBits: 1,
    injectParityError: true, injectFramingError: true
  }
};

/**
 * Build full asynchronous UART frame with RS-232 (-12V=1, +12V=0) and TTL (+5V=1, 0V=0) levels.
 */
export function buildUartFrame(cfg) {
  const byteVal = parseInt(cfg.charHex, 16) & 0xFF;
  const dataBits = Math.max(5, Math.min(8, Number(cfg.dataBits) || 8));
  const stopBits = Number(cfg.stopBits) === 2 ? 2 : 1;
  const parityMode = ['none', 'odd', 'even'].includes(cfg.parity) ? cfg.parity : 'none';
  const baud = Math.max(110, Number(cfg.baud) || 9600);

  const mask = (1 << dataBits) - 1;
  const maskedVal = byteVal & mask;
  // UART transmits LSB (D0) first!
  const dataLsb = [];
  let onesCount = 0;
  for (let i = 0; i < dataBits; i++) {
    const bit = (maskedVal >> i) & 1;
    dataLsb.push(bit);
    onesCount += bit;
  }

  let parityBit = null;
  if (parityMode === 'even') parityBit = onesCount % 2 === 0 ? 0 : 1;
  if (parityMode === 'odd') parityBit = onesCount % 2 === 0 ? 1 : 0;

  const bits = [];
  bits.push({ kind: 'idle', label: 'Idle', txBit: 1, rxBit: 1, error: false });
  bits.push({ kind: 'start', label: 'Start', txBit: 0, rxBit: 0, error: false });

  dataLsb.forEach((b, idx) => {
    const flip = Boolean(cfg.injectParityError) && idx === 0;
    bits.push({
      kind: 'data',
      label: `D${idx}`,
      txBit: b,
      rxBit: flip ? (1 - b) : b,
      error: flip
    });
  });

  if (parityBit !== null) {
    bits.push({ kind: 'parity', label: parityMode === 'even' ? 'P(E)' : 'P(O)', txBit: parityBit, rxBit: parityBit, error: false });
  }

  for (let s = 0; s < stopBits; s++) {
    const frameErr = Boolean(cfg.injectFramingError) && s === 0;
    bits.push({
      kind: 'stop',
      label: stopBits > 1 ? `Stop${s + 1}` : 'Stop',
      txBit: 1,
      rxBit: frameErr ? 0 : 1,
      error: frameErr
    });
  }
  bits.push({ kind: 'idle', label: 'Idle', txBit: 1, rxBit: 1, error: false });

  // Receiver side error detection
  let rxVal = 0, rxOnes = 0;
  const rxDataBits = bits.filter(b => b.kind === 'data');
  rxDataBits.forEach((b, idx) => {
    rxVal |= (b.rxBit << idx);
    rxOnes += b.rxBit;
  });

  let parityError = false;
  if (parityBit !== null) {
    const expectedRxParity = parityMode === 'even' ? (rxOnes % 2) : (1 - (rxOnes % 2));
    parityError = expectedRxParity !== parityBit;
  }
  const framingError = bits.filter(b => b.kind === 'stop').some(b => b.rxBit !== 1);

  const frameTotalBits = 1 + dataBits + (parityBit !== null ? 1 : 0) + stopBits;
  const bitTimeMs = 1000 / baud;
  const frameTimeMs = frameTotalBits * bitTimeMs;
  const efficiencyPct = (dataBits / frameTotalBits) * 100;
  const usefulDataRate = baud * (dataBits / frameTotalBits);
  const divisor8250 = Math.round(1843200 / (16 * baud));

  // Add voltage fields per standard
  bits.forEach(b => {
    b.rs232TxV = b.txBit === 0 ? '+12V' : '-12V';
    b.rs232RxV = b.rxBit === 0 ? '+12V' : '-12V';
    b.ttlTxV = b.txBit === 1 ? '+5V' : '0V';
    b.ttlRxV = b.rxBit === 1 ? '+5V' : '0V';
  });

  return {
    txVal: maskedVal,
    rxVal,
    txChar: maskedVal >= 32 && maskedVal <= 126 ? String.fromCharCode(maskedVal) : '·',
    rxChar: rxVal >= 32 && rxVal <= 126 ? String.fromCharCode(rxVal) : '·',
    txHex: maskedVal.toString(16).toUpperCase().padStart(2, '0') + 'h',
    rxHex: rxVal.toString(16).toUpperCase().padStart(2, '0') + 'h',
    txBinMsb: maskedVal.toString(2).padStart(dataBits, '0'),
    dataLsb,
    parityBit,
    bits,
    metrics: {
      baudRate: baud,
      bitRate: baud, // 1 bit per symbol in baseband NRZ UART
      frameTotalBits,
      bitTimeMs,
      frameTimeMs,
      efficiencyPct,
      usefulDataRate,
      divisor8250,
      divisor8250Hex: divisor8250.toString(16).toUpperCase().padStart(4, '0') + 'h',
      parityError,
      framingError
    }
  };
}
