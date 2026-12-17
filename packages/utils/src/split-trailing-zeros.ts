function isDigit(character: string | undefined) {
  return character !== undefined && character >= '0' && character <= '9';
}

function countTrailingZeros(digits: string) {
  let count = 0;
  while (count < digits.length && digits[digits.length - 1 - count] === '0') count += 1;
  return count;
}

export function splitTrailingZeros(amount: string) {
  const unsplit = { significant: amount, trailing: '' };
  const dotIndex = amount.lastIndexOf('.');
  if (dotIndex < 1 || !isDigit(amount[dotIndex - 1])) return unsplit;
  const fraction = amount.slice(dotIndex + 1);
  if (![...fraction].every(isDigit)) return unsplit;
  const zeroCount = countTrailingZeros(fraction);
  if (zeroCount === 0) return unsplit;
  const significant = amount.slice(0, amount.length - zeroCount);
  const trailing = amount.slice(amount.length - zeroCount);
  if (significant.endsWith('.'))
    return { significant: significant.slice(0, -1), trailing: `.${trailing}` };
  return { significant, trailing };
}
