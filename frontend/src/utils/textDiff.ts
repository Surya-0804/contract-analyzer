export interface DiffToken {
  type: "equal" | "add" | "remove";
  text: string;
}

/**
 * Compute a simple word/whitespace-preserving LCS diff between original and revised text.
 */
export function computeWordDiff(original: string, revised: string): DiffToken[] {
  const left = original.split(/(\s+)/).filter((token) => token.length > 0);
  const right = revised.split(/(\s+)/).filter((token) => token.length > 0);

  const m = left.length;
  const n = right.length;
  // Guard against quadratic DP blowup on extraordinarily long clauses.
  if (m * n > 250_000) {
    return [
      { type: "remove", text: original },
      { type: "add", text: revised },
    ];
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0),
  );

  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (left[i] === right[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const rawTokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (left[i] === right[j]) {
      rawTokens.push({ type: "equal", text: left[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rawTokens.push({ type: "remove", text: left[i] });
      i += 1;
    } else {
      rawTokens.push({ type: "add", text: right[j] });
      j += 1;
    }
  }

  while (i < m) {
    rawTokens.push({ type: "remove", text: left[i] });
    i += 1;
  }
  while (j < n) {
    rawTokens.push({ type: "add", text: right[j] });
    j += 1;
  }

  // Merge adjacent tokens of the same type to keep DOM spans compact.
  const merged: DiffToken[] = [];
  for (const token of rawTokens) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === token.type) {
      prev.text += token.text;
    } else {
      merged.push({ ...token });
    }
  }
  return merged;
}
